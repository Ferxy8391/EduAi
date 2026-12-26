import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function localReply(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("hello") || lower.includes("merhaba")) {
    return "Hello! How are you today? / Merhaba! Bugün nasılsın?";
  }
  if (lower.includes("grammar") || lower.includes("dil bilgisi")) {
    return "Present Simple için özne + fiil kullanılır: I study English. / Ben İngilizce çalışırım.";
  }
  if (lower.includes("present") || lower.includes("simple")) {
    return "Present Simple: He studies English. Olumsuz: He does not study. Soru: Does he study?";
  }
  if (lower.includes("word") || lower.includes("kelime")) {
    return "Bugünün kelimesi: 'important' = önemli. Example: This is an important lesson.";
  }
  if (lower.includes("correct") || lower.includes("düzelt")) {
    return "Cümlelerini yaz; burada temel İngilizce düzeltme örnekleri verebilirim. Örnek: 'I am student' → 'I am a student'.";
  }

  return "İngilizce çalışma isteğini aldım. Daha kısa bir cümle yazabilir misin? Örn: 'Present Simple nedir?'";
}

export function AiChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Merhaba! Ben yerel İngilizce çalışma asistanıyım. API bağlantısı kullanılmadan temel İngilizce yardım sunabilirim."
    }
  ]);
  const [input, setInput] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message) {
      return;
    }

    setMessages((current) => [
      ...current,
      { role: "user", content: message },
      { role: "assistant", content: localReply(message) }
    ]);
    setInput("");
  }

  return (
    <main className="learning-page">
      <header className="learning-header">
        <Brand compact />
        <Link to="/dashboard">Dashboard</Link>
      </header>

      <section className="chat-layout">
        <div className="chat-title">
          <span className="eyebrow">Yerel AI sohbet</span>
          <h1>İngilizce çalışma asistanı</h1>
          <p>
            Bu ekran API bağlantısı olmadan yerel örnek yanıtlar verir.
            Gerçek yapay zekâ API’si bağlanmamıştır.
          </p>
        </div>

        <div className="chat-window">
          <div className="chat-messages">
            {messages.map((message, index) => (
              <div
                className={`chat-message chat-message--${message.role}`}
                key={`${message.role}-${index}`}
              >
                <span>{message.role === "user" ? "Sen" : "Asistan"}</span>
                <p>{message.content}</p>
              </div>
            ))}
          </div>

          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Örn: Present Simple nedir?"
            />
            <button className="primary-button" type="submit">Gönder</button>
          </form>
        </div>
      </section>
    </main>
  );
}
