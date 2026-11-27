
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormField from "../FormFild/FormField";
import FileDropzone from "../FileDrop/FileDropzone";
import TipsBox from "../TipsBox/TipsBox";
import { api } from "../../api";
import "./SupportForm.css";

const CATEGORIES = ["Hardware", "Software", "Network", "Payments", "Other"];

const emptyForm = {
  title: "",
  category: "",
  description: "",
};

export default function SupportForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setSubmitError("");
  }

  function validate() {
    const next = {};

    if (!form.title.trim()) next.title = "Enter a title.";
    if (!form.category) next.category = "Choose a category.";
    if (!form.description.trim()) {
      next.description = "Describe the problem.";
    }

    return next;
  }

  
async function handleSubmit(e) {
  e.preventDefault();

  const next = validate();
  setErrors(next);

  if (Object.keys(next).length > 0) return;

  setSubmitting(true);
  setSubmitError("");

  try {
    // Create the ticket first
    const result = await api.createTicket({
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      source: "main_pos",
    });

    // Upload selected attachments
    for (const file of files) {
      await api.uploadAttachment(result.ticket_id, file);
    }

    const ticket = {
      id: result.ticket_number,
      ticketId: result.ticket_id,
      subject: form.title,
      category: form.category,
      submittedBy: "Your account",
      status: "Open",
    };

    navigate("/submitted", { state: { ticket } });
  } catch (error) {
    setSubmitError(
      error.message || "Could not submit your ticket or upload attachments."
    );
  } finally {
    setSubmitting(false);
  }
}


  function handleClear() {
    setForm(emptyForm);
    setFiles([]);
    setErrors({});
    setSubmitError("");
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate>
      <h1>Make a support request</h1>

      <p className="hint">
        Fields marked <span className="required">*</span> are required.
      </p>

      <div className="row">
        <FormField id="title" label="Title" required error={errors.title}>
          <input
            id="title"
            name="title"
            value={form.title}
            onChange={handleChange}
            aria-invalid={!!errors.title}
          />
        </FormField>

        <FormField
          id="category"
          label="Category"
          required
          error={errors.category}
        >
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            aria-invalid={!!errors.category}
          >
            <option value="" disabled>
              Select a category
            </option>

            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        id="description"
        label="Description"
        required
        error={errors.description}
      >
        <textarea
          id="description"
          name="description"
          rows={6}
          value={form.description}
          onChange={handleChange}
          aria-invalid={!!errors.description}
        />
      </FormField>

      <div className="attachments-field">
        <FormField label="Attachments (optional)">
          <FileDropzone files={files} onChange={setFiles} />
        </FormField>
      </div>

      <TipsBox />

      {submitError && (
        <p className="error" role="alert">
          {submitError}
        </p>
      )}

      <div className="actions">
        <button
          type="button"
          className="btn btn--danger"
          onClick={handleClear}
          disabled={submitting}
        >
          Clear
        </button>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={submitting}
        >
          {submitting ? "Submitting..." : "Submit ticket"}
        </button>
      </div>
    </form>
  );
}
