"""Title similarity utilities for duplicate detection."""


def levenshtein_distance(s1: str, s2: str) -> int:
    """Compute Levenshtein distance between two strings."""
    m, n = len(s1), len(s2)
    dp = list(range(n + 1))
    for i in range(1, m + 1):
        prev = dp[0]
        dp[0] = i
        for j in range(1, n + 1):
            temp = dp[j]
            if s1[i - 1] == s2[j - 1]:
                dp[j] = prev
            else:
                dp[j] = 1 + min(prev, dp[j], dp[j - 1])
            prev = temp
    return dp[n]


def similarity_score(s1: str, s2: str) -> float:
    """Return a similarity score between 0 and 1 (1 = identical)."""
    s1, s2 = s1.lower(), s2.lower()
    max_len = max(len(s1), len(s2), 1)
    return 1 - levenshtein_distance(s1, s2) / max_len


def find_similar_titles(
    query: str, candidates: list[tuple[str, str]], threshold: float = 0.4, top_n: int = 5
) -> list[str]:
    """Return IDs of top_n candidates with similarity above threshold."""
    scored = [
        (item_id, similarity_score(query, title))
        for item_id, title in candidates
    ]
    scored.sort(key=lambda x: x[1], reverse=True)
    return [item_id for item_id, score in scored[:top_n] if score >= threshold]
