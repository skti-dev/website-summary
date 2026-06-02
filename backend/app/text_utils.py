OBJECTIVE_SUMMARY_MAX_LEN = 150


def fit_objective_summary(
    text: str,
    max_len: int = OBJECTIVE_SUMMARY_MAX_LEN,
) -> str:
    """Garante resumo objetivo ≤ max_len, cortando na última palavra cabível."""
    collapsed = " ".join(text.split())
    if len(collapsed) <= max_len:
        return collapsed

    chunk = collapsed[:max_len]
    last_space = chunk.rfind(" ")
    if last_space >= max_len // 2:
        return chunk[:last_space].rstrip()
    return chunk.rstrip()
