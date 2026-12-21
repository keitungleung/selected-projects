"""A miniature topic index for preparing notes for an AI session. Runs offline."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Note:
    key: str
    topic: str
    revision: int
    text: str
    shareable: bool = False


def brief(notes, topic):
    """Resolve the latest revision before checking permission to include its text."""
    latest = {}
    seen = set()
    for note in notes:
        identity = (note.key, note.revision)
        if identity in seen:
            raise ValueError("Conflicting note revisions")
        seen.add(identity)
        if note.key not in latest or note.revision > latest[note.key].revision:
            latest[note.key] = note
    return [
        f"[{key} r{note.revision}] {note.text}"
        for key, note in sorted(latest.items())
        if note.topic == topic and note.shareable
    ]


if __name__ == "__main__":
    sample = [
        Note("mix", "music", 1, "Keep the long intro.", True),
        Note("mix", "music", 2, "Cut the first eight bars.", True),
        Note("draft", "music", 1, "Unreleased notes stay local."),
        Note("repairs", "machinery", 1, "Check the tracks.", True),
    ]
    print(*brief(sample, "music"), sep="\n")
