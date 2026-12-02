#!/usr/bin/env python3
"""Safely extract one reviewed jacobdanderson.net runtime archive."""

from contextlib import ExitStack
import os
from pathlib import PurePosixPath
import shutil
import stat
import sys
import tarfile

MAX_MEMBERS = 50_000
MAX_ARCHIVE_BYTES = 256 * 1024 * 1024
MAX_EXPANDED_BYTES = 512 * 1024 * 1024
MAX_MEMBER_BYTES = 128 * 1024 * 1024
MAX_METADATA_BYTES = 8 * 1024 * 1024
MAX_PATH_BYTES = 4_096
MAX_PATH_DEPTH = 64
COPY_CHUNK_BYTES = 1024 * 1024
METADATA_PATHS = {
    ".runtime-manifest.json",
    "back-end/package.json",
    "back-end/package-lock.json",
    "front-end/dist/deployment.json",
}


def fail(message: str) -> None:
    raise SystemExit(message)


def archive_size(descriptor: int) -> int:
    metadata = os.fstat(descriptor)
    if not stat.S_ISREG(metadata.st_mode) or not 0 < metadata.st_size <= MAX_ARCHIVE_BYTES:
        fail("Runtime archive must be a nonempty regular file within the compressed-size limit.")
    return metadata.st_size


def copy_reviewed_archive(source_path: str, destination_path: str) -> None:
    with ExitStack() as resources:
        source_descriptor = os.open(source_path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
        source = resources.enter_context(os.fdopen(source_descriptor, "rb"))
        expected_size = archive_size(source_descriptor)
        destination_descriptor = os.open(destination_path, os.O_WRONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
        destination = resources.enter_context(os.fdopen(destination_descriptor, "wb"))
        destination_stat = os.fstat(destination_descriptor)
        if (
            not stat.S_ISREG(destination_stat.st_mode)
            or destination_stat.st_uid != os.geteuid()
            or stat.S_IMODE(destination_stat.st_mode) != 0o600
            or destination_stat.st_nlink != 1
            or destination_stat.st_size != 0
        ):
            fail("Protected archive destination must be a private owned empty regular file.")

        remaining = expected_size
        while remaining:
            chunk = source.read(min(COPY_CHUNK_BYTES, remaining))
            if not chunk:
                fail("Runtime archive changed during the bounded copy.")
            destination.write(chunk)
            remaining -= len(chunk)
        if source.read(1) or archive_size(source_descriptor) != expected_size:
            fail("Runtime archive changed during the bounded copy.")
        destination.flush()
        if os.fstat(destination_descriptor).st_size != expected_size:
            fail("Protected archive copy has an unexpected size.")


def validated_members(bundle: tarfile.TarFile):
    seen: set[str] = set()
    member_count = 0
    total_size = 0
    for member in bundle:
        member_count += 1
        if member_count > MAX_MEMBERS:
            fail("Archive exceeds the bounded member-count limit.")
        name = member.name
        while name.startswith("./"):
            name = name[2:]
        if not name:
            if not member.isdir():
                fail("Archive contains an empty non-directory entry.")
            name = "."
        relative = PurePosixPath(name)
        if relative.is_absolute() or ".." in relative.parts or "\\" in name or "\x00" in name:
            fail(f"Archive contains an unsafe path: {member.name}")
        try:
            path_bytes = len(name.encode("utf-8"))
        except UnicodeEncodeError:
            fail("Archive contains an invalid Unicode path.")
        if path_bytes > MAX_PATH_BYTES or len(relative.parts) > MAX_PATH_DEPTH:
            fail(f"Archive path exceeds the bounded length or depth: {member.name}")
        if name in seen:
            fail(f"Archive contains a duplicate path: {name}")
        seen.add(name)
        if not member.isdir() and not member.isfile():
            fail(f"Archive contains a link or special file: {name}")
        if member.isfile():
            if member.size < 0:
                fail("Archive contains a negative file size.")
            if member.size > MAX_MEMBER_BYTES:
                fail("Archive member exceeds the bounded file-size limit.")
            if relative.as_posix() in METADATA_PATHS and member.size > MAX_METADATA_BYTES:
                fail("Archive metadata exceeds the bounded file-size limit.")
            total_size += member.size
        if total_size > MAX_EXPANDED_BYTES:
            fail("Archive exceeds the bounded expanded-size limit.")
        yield member, name, relative.parts


def open_directory(root_descriptor: int, parts: tuple[str, ...]) -> int:
    current_descriptor = os.dup(root_descriptor)
    try:
        for component in parts:
            try:
                os.mkdir(component, mode=0o700, dir_fd=current_descriptor)
            except FileExistsError:
                pass
            child_descriptor = os.open(
                component,
                os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW,
                dir_fd=current_descriptor,
            )
            os.close(current_descriptor)
            current_descriptor = child_descriptor
            os.fchmod(current_descriptor, 0o755)
        return current_descriptor
    except BaseException:
        os.close(current_descriptor)
        raise


def extract_archive(archive_path: str, destination_path: str) -> None:
    with ExitStack() as resources:
        archive_descriptor = os.open(archive_path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
        archive_file = resources.enter_context(os.fdopen(archive_descriptor, "rb"))
        archive_size(archive_descriptor)

        destination_descriptor = os.open(
            destination_path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        )
        resources.callback(os.close, destination_descriptor)
        destination_stat = os.fstat(destination_descriptor)
        if destination_stat.st_uid != os.geteuid() or destination_stat.st_mode & 0o022:
            fail("Extraction destination must be owned by the extractor and not writable by others.")
        if os.listdir(destination_descriptor):
            fail("Extraction destination must be empty.")

        with tarfile.open(fileobj=archive_file, mode="r:gz") as bundle:
            for _member, _name, _parts in validated_members(bundle):
                pass

        archive_file.seek(0)
        old_umask = os.umask(0o077)
        try:
            with tarfile.open(fileobj=archive_file, mode="r:gz") as bundle:
                for member, name, parts in validated_members(bundle):
                    if member.isdir():
                        directory_descriptor = open_directory(destination_descriptor, parts)
                        os.close(directory_descriptor)
                        continue

                    parent_descriptor = open_directory(destination_descriptor, parts[:-1])
                    try:
                        source = bundle.extractfile(member)
                        if source is None:
                            fail(f"Archive file has no readable payload: {name}")
                        with source:
                            output_descriptor = os.open(
                                parts[-1],
                                os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                                0o600,
                                dir_fd=parent_descriptor,
                            )
                            with os.fdopen(output_descriptor, "wb") as output:
                                shutil.copyfileobj(source, output, length=1024 * 1024)
                                output.flush()
                                os.fchmod(output.fileno(), 0o644)
                    finally:
                        os.close(parent_descriptor)
        finally:
            os.umask(old_umask)
        os.fchmod(destination_descriptor, 0o755)


def main() -> None:
    if len(sys.argv) == 4 and sys.argv[1] == "--copy-reviewed":
        copy_reviewed_archive(sys.argv[2], sys.argv[3])
        return
    if len(sys.argv) != 3:
        fail("Usage: extract-runtime-artifact.py <runtime.tar.gz> <empty-destination>")
    extract_archive(sys.argv[1], sys.argv[2])


if __name__ == "__main__":
    main()
