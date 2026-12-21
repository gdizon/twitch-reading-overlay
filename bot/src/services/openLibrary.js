const SEARCH_URL = "https://openlibrary.org/search.json";
const COVER_URL = "https://covers.openlibrary.org/b/id";

export async function searchBook(title, author = "") {
  const cleanTitle = title.trim();
  const cleanAuthor = author.trim();

  if (!cleanTitle) {
    return null;
  }

  const params = new URLSearchParams({
    title: cleanTitle,
    limit: "1",
    fields: "key,title,author_name,cover_i",
  });

  if (cleanAuthor) {
    params.set("author", cleanAuthor);
  }

  const response = await fetch(
    `${SEARCH_URL}?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Open Library request failed: ${response.status}`
    );
  }

  const data = await response.json();
  const book = data.docs?.[0];

  if (!book) {
    return null;
  }

  return {
    bookTitle: book.title,
    author: book.author_name?.join(", ") || null,
    coverUrl: book.cover_i
      ? `${COVER_URL}/${book.cover_i}-M.jpg?default=false`
      : null,
    openLibraryId: book.key || null,
  };
}