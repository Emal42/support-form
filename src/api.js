
const API_URL = import.meta.env.VITE_API_URL;

async function request(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        cache: "no-store",
        headers: {
            "X-Dev-Auth-Key": import.meta.env.VITE_DEV_AUTH_KEY,
            "X-Dev-User-Id": import.meta.env.VITE_DEV_USER_ID,
            ...(options.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
  let errorMessage = "Something went wrong";

  if (typeof data.detail === "string") {
    errorMessage = data.detail;
  } else if (Array.isArray(data.detail)) {
    errorMessage = data.detail
      .map((item) => item.msg || JSON.stringify(item))
      .join(", ");
  } else if (data.detail && typeof data.detail === "object") {
    errorMessage =
      data.detail.message ||
      data.detail.msg ||
      JSON.stringify(data.detail);
  } else if (data.message) {
    errorMessage = data.message;
  }

  throw new Error(errorMessage);
}

    return data;
}

export const api = {
    getTickets: () =>
        request("/tickets"),

    getTicket: (ticketId) =>
        request(`/tickets/${ticketId}`),

    createTicket: (ticketData) =>
        request("/tickets", {
            method: "POST",
            body: JSON.stringify(ticketData),
        }),

    getMessages: (ticketId) =>
        request(`/tickets/${ticketId}/messages`),

    sendMessage: (ticketId, message) =>
        request(`/tickets/${ticketId}/messages`, {
            method: "POST",
            body: JSON.stringify({ message }),
        }),

    closeTicket: (ticketId) =>
        request(`/tickets/${ticketId}/close`, {
            method: "PATCH",
        }),
    reopenTicket: (ticketId, reason) =>
        request(`/tickets/${ticketId}/reopen`, {
            method: "PATCH",
            body: JSON.stringify({
                reason: reason,
            }),
        }),
    markMessagesRead: (ticketId) =>
        request(`/tickets/${ticketId}/messages/read`, {
            method: "PATCH",
        }),
    uploadAttachment: (ticketId, file) => {
        const formData = new FormData();
        formData.append("file", file);

        return request(`/tickets/${ticketId}/attachments`, {
            method: "POST",
            body: formData,
        });
    },
};

