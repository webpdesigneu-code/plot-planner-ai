export const generateImageFromGemini = async (prompt: string): Promise<string> => {
  // UWAGA: Wywołanie API zostało przeniesione na bezpieczny serwer (Vercel Backend)
  // To chroni Twój klucz API przed kradzieżą. Frontend uderza teraz tylko do /api/generate
  
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Błąd połączenia z backendem Vercel.');
    }

    return data.image; // Oczekujemy, że API zwróci base64 w data.image
  } catch (error) {
    console.error("Frontend Request Error:", error);
    throw error;
  }
};
