
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import StatusPill from "../StatusPill/StatusPill";
import MessageBubble from "../MessageBubble/MessageBubble";
import { formatDate } from "../../data/Ticket";
import { api } from "../../api";
import "./TicketDetail.css";

function formatStatus(status) {
  if (status === "Awaiting Reply") return "Waiting for you";
  if (status === "In Progress" || status === "Open") return "In progress";
  return status;
}

function formatMessageTime(date) {
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  async function loadTicket() {
    try {
      setError("");

      const [ticketData, messageData] = await Promise.all([
        api.getTicket(id),
        api.getMessages(id),
      ]);

      // Check whether any staff replies are unread
      const hasUnreadStaffMessages = messageData.messages.some(
        (message) =>
          message.sender_type === "staff" && !message.is_read
      );

      // Mark staff replies as read when the customer views the ticket
      if (hasUnreadStaffMessages) {
        await api.markMessagesRead(id);
      }

      setTicket(ticketData);

      setMessages(
        messageData.messages.map((message) => ({
          id: message.message_id,
          from: message.sender_type === "customer" ? "user" : "support",
          author: message.staff_name || "Support",
          time: formatMessageTime(message.created_at),
          text: message.message,
          seen: message.sender_type === "staff" || message.is_read,
        }))
      );
    } catch (err) {
      setError(err.message || "Could not load this ticket.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTicket();

    const interval = setInterval(() => {
      loadTicket();
    }, 5000);

    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();

    if (!text.trim() || sending) return;

    setSending(true);
    setError("");

    try {
      await api.sendMessage(id, text.trim());
      setText("");
      await loadTicket();
    } catch (err) {
      setError(err.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  async function handleResolve() {
    try {
      setError("");
      await api.closeTicket(id);
      await loadTicket();
    } catch (err) {
      setError(err.message || "Could not close this ticket.");
    }
  }

  if (loading) {
    return (
      <section className="panel">
        <p>Loading ticket...</p>
      </section>
    );
  }

  if (error && !ticket) {
    return (
      <section className="panel">
        <h1>Could not load ticket</h1>
        <p className="error">{error}</p>
        <Link to="/tickets">Back to your tickets</Link>
      </section>
    );
  }

  if (!ticket) {
    return (
      <section className="panel">
        <h1>Ticket not found</h1>
        <Link to="/tickets">Back to your tickets</Link>
      </section>
    );
  }

  const resolved = ticket.status === "Resolved";

  return (
    <section className="panel">
      <div className="detail-head">
        <button
          type="button"
          className="back"
          aria-label="Back to tickets"
          onClick={() => navigate("/tickets")}
        >
          ←
        </button>

        <h1>#{ticket.ticket_number} · {ticket.title}</h1>

        <StatusPill status={formatStatus(ticket.status)} />

        {!resolved && (
          <button
            type="button"
            className="btn btn--success"
            onClick={handleResolve}
          >
            ✓ Mark as resolved
          </button>
        )}
      </div>

      <div className="meta">
        <span className="chip">{ticket.category}</span>
        <span className="chip">
          Created {formatDate(ticket.created_at)}
        </span>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="chat">
        <p className="system-note">
          Ticket created on the website · {formatDate(ticket.created_at)}
        </p>

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={handleSend}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={resolved ? "This ticket is resolved" : "Write the message..."}
          aria-label="Message"
          disabled={resolved || sending}
        />

        <button
          type="submit"
          className="btn btn--primary"
          disabled={resolved || sending || !text.trim()}
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
}
