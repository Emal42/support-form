
import { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";

import TabBar from "./components/TabBar/TabBar";
import SupportForm from "./components/Form/SupportForm";
import TicketConfirmation from "./components/Confirmation/TicketConfirmation";
import TicketList from "./components/TicketList/TicketList";
import TicketDetail from "./components/TicketDetail/TicketDetail";
import { api } from "./api";

import "./SupportRequest.css";

const TABS = [
  { label: "Make a support request", path: "/" },
  { label: "Manage Tickets", path: "/tickets" },
  { label: "Goober time", path: "/articles" },
  { label: "Goofy Goober", path: "/bot" },
];

function Placeholder({ title }) {
  return (
    <section className="panel">
      <h1>{title}</h1>
      <p className="hint">Unlucky try again later</p>
    </section>
  );
}

function formatStatus(status) {
  if (status === "Awaiting Reply") return "Waiting for you";
  if (status === "In Progress") return "In progress";
  if (status === "Open") return "In progress";
  return status;
}

export default function SupportRequest() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadTickets() {
    try {
      setError("");

      const result = await api.getTickets();

      const formattedTickets = result.tickets.map((ticket) => ({
        id: ticket.ticket_number,
        ticketId: ticket.ticket_id,
        title: ticket.title,
        category: ticket.category,
        status: formatStatus(ticket.status),

        // Red dot when staff messages are unread
        unread: ticket.has_unread_staff_messages,

        // Total number of messages in the ticket
        messageCount: ticket.message_count ?? 0,

        // Number of unread staff messages
        unreadCount: ticket.unread_staff_count ?? 0,

        createdAt: ticket.created_at,
        updatedAt: ticket.updated_at || ticket.created_at,
        agents: [],
        messages: [],
      }));

      setTickets(formattedTickets);
    } catch (err) {
      setError(err.message || "Could not load your tickets.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  const unreadCount = tickets.filter((ticket) => ticket.unread).length;

  return (
    <div className="support-app">
      <TabBar tabs={TABS} ticketCount={unreadCount} />

      <Routes>
        <Route path="/" element={<SupportForm />} />

        <Route path="/submitted" element={<TicketConfirmation />} />

        <Route
          path="/tickets"
          element={
            loading ? (
              <section className="panel">
                <p>Loading your tickets...</p>
              </section>
            ) : error ? (
              <section className="panel">
                <h1>Could not load tickets</h1>
                <p className="error">{error}</p>
                <button className="btn btn--primary" onClick={loadTickets}>
                  Try again
                </button>
              </section>
            ) : (
              <TicketList tickets={tickets} />
            )
          }
        />

        <Route
          path="/tickets/:id"
          element={<TicketDetail tickets={tickets} />}
        />

        <Route path="/articles" element={<Placeholder title="Goober time" />} />
        <Route path="/bot" element={<Placeholder title="Goofy Goober" />} />
      </Routes>
    </div>
  );
}
