export async function searchBook(title, author = "") {
  try {
    const params = new URLSearchParams({
      title,
      limit: "1",
      fields: "key,title,author_name,cover_i",
    });

    if (author) {
      params.set("author", author);
    }

    const response = await fetch(
      `https://openlibrary.org/search.json?${params}`,
      {
        next: { revalidate: 86400 },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to retrieve book information");
    }

    const data = await response.json();

    if (!data.docs?.length) {
      return null;
    }

    const book = data.docs[0];

    return {
      bookTitle: book.title,
      author: book.author_name?.join(", ") || null,
      coverUrl: book.cover_i
        ? `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg?default=false`
        : null,
      openLibraryId: book.key,
    };
  } catch (error) {
    console.error("Open Library error:", error);
    return null;
  }
}