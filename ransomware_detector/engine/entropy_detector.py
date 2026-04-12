"""
entropy_detector.py
Calculates Shannon entropy of a file's bytes.
Flags files with entropy > ENTROPY_THRESHOLD as potentially encrypted.
"""
import math
import os

ENTROPY_THRESHOLD = 7.5
MAX_READ_BYTES = 1_048_576  # 1 MB sample


def calculate_entropy(data: bytes) -> float:
    """Return Shannon entropy (0.0 – 8.0) for the given byte sequence."""
    if not data:
        return 0.0

    freq: dict[int, int] = {}
    for byte in data:
        freq[byte] = freq.get(byte, 0) + 1

    length = len(data)
    entropy = 0.0
    for count in freq.values():
        p = count / length
        entropy -= p * math.log2(p)

    return round(entropy, 4)


def check_file_entropy(filepath: str) -> dict:
    """
    Read a file (up to MAX_READ_BYTES) and return entropy analysis.

    Returns:
        {
            "filepath": str,
            "entropy": float,
            "flagged": bool,
            "size_bytes": int,
            "error": str | None
        }
    """
    result = {
        "filepath": filepath,
        "entropy": 0.0,
        "flagged": False,
        "size_bytes": 0,
        "error": None,
    }

    try:
        size = os.path.getsize(filepath)
        result["size_bytes"] = size

        with open(filepath, "rb") as f:
            data = f.read(MAX_READ_BYTES)

        entropy = calculate_entropy(data)
        result["entropy"] = entropy
        result["flagged"] = entropy > ENTROPY_THRESHOLD

    except (OSError, PermissionError) as exc:
        result["error"] = str(exc)

    return result
