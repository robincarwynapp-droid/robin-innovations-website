import { PortalHeader } from "./components/robin/PortalHeader";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { useState, useLayoutEffect, type ReactNode } from "react";
import { ContractorDash, Navigation } from "./routes";
import { DemoMessages } from "./routes/messages";
import { Btn, Card } from "./components/robin/ui";
import { SavedEstimateDetails } from "./components/robin/SavedEstimateDetails";
import { RotaryRolodex } from "./components/robin/RotaryRolodex";
import { CalendarMonth } from "./components/robin/CalendarMonth";
import { AssignmentSchedule } from "./components/robin/AssignmentSummary";
import { UpdateEntry } from "./components/robin/UpdateEntry";
import { sample as s, isoDate, type Job } from "./lib/store";
import { money } from "./lib/estimate";
import { sessionsFor } from "./lib/jobs";
import { assignmentDisplayStatus, assignmentStatusLabels } from "./lib/assignment-history";
import { invoiceTermsLabel } from "./lib/invoice-terms";
import { client, job, prepareEstimate, generateInvoice, saveClient, approveJob } from "./workflow";

const frame = window.frameElement as HTMLIFrameElement | null;
const host = frame?.parentElement;
const dialog = host?.closest("dialog");
const root = document.getElementById("root")!;
const app = createRoot(root);

function Contact() {
  return (
    <Card>
      <strong>{client.name}</strong>
      <p>{client.address}</p>
      <p>
        {client.phone} · {client.email}
      </p>
      <p>{client.notes}</p>
    </Card>
  );
}

function Ticket({ work }: { work: Job }) {
  return (
    <Card>
      <h3 className="font-bold">{work.title}</h3>
      <p>{s.clients.find((c) => c.id === work.clientId)?.name}</p>
      <AssignmentSchedule address={work.address} sessions={sessionsFor(work)} lang="en" />
      {s.assignments
        .filter((a) => a.jobId === work.id)
        .map((a) => (
          <p key={a.id}>
            {s.team.find((m) => m.id === a.memberId)?.name} ·{" "}
            {assignmentStatusLabels[assignmentDisplayStatus(a.status, work.status)]}
          </p>
        ))}
    </Card>
  );
}

function Calendar() {
  const [date, select] = useState(job.date);
  const [month, display] = useState(new Date(date + "T12:00"));
  const today = isoDate(new Date());
  const rows = s.jobs.filter((j) => j.date === date);
  return (
    <>
      <CalendarMonth
        lang="en"
        month={month}
        selected={date}
        today={today}
        count={(day) => s.jobs.filter((j) => j.date === day).length}
        onSelect={select}
        onDisplayMonth={display}
        onMonth={(offset) => display(new Date(month.getFullYear(), month.getMonth() + offset, 1))}
        onToday={() => {
          display(new Date());
          select(today);
        }}
      />
      {rows.map((j) => (
        <Ticket key={j.id} work={j} />
      ))}
      {!rows.length && <p>No jobs scheduled for {date}.</p>}
    </>
  );
}

function Directory() {
  const [id, select] = useState(s.team[0]!.id);
  const member = s.team.find((m) => m.id === id)!;
  return (
    <>
      <RotaryRolodex
        professional
        cards={s.team}
        selected={id}
        onSelect={select}
        label="Professionals"
        indexLabel="Last name"
        openLabel="View assignments"
        onOpen={() => openView("crew-" + id)}
        render={(m) => (
          <div className="p-4">
            <strong>{m.name}</strong>
            <p>{m.role}</p>
            <p>{m.phone}</p>
          </div>
        )}
      />
      <Btn onClick={() => openView("crew-" + id)}>View {member.name}’s assignments</Btn>
    </>
  );
}

function Invoice() {
  const bill = generateInvoice();
  const customer = s.clients.find((c) => c.id === bill.clientId)!;
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <strong>{s.business.name}</strong>
        <strong>Invoice #{bill.invoiceId}</strong>
      </div>
      <p>
        {s.business.address}
        <br />
        {s.business.email} · {s.business.phone}
      </p>
      <p>
        Bill to
        <br />
        <strong>{customer.name}</strong>
        <br />
        {bill.serviceAddress}
      </p>
      <p>
        {bill.jobLabel} · {job.date}
      </p>
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.lines.map((line) => (
            <tr key={line.description} className="border-t">
              <td className="py-3">{line.description}</td>
              <td>{line.quantity}</td>
              <td className="text-right">{money(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t pt-3 text-right font-bold">Balance due {money(bill.balance)}</p>
      <p>{bill.terms && invoiceTermsLabel(bill.terms)} · Thank you for your business.</p>
    </Card>
  );
}

function Guide({ view }: { view: string }) {
  const guide = (title: string, help: string, content: ReactNode, action: string, next: string) => (
    <section className="mx-auto max-w-3xl space-y-4 break-words p-4">
      <Btn variant="outline" onClick={() => openView("overview")}>
        ← Dashboard
      </Btn>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p>{help}</p>
      {content}
      <Btn onClick={() => openView(next)}>{action}</Btn>
    </section>
  );
  const work = s.jobs.find((j) => j.id === view);
  if (work)
    return guide(
      "Job ticket",
      "Review the scheduled visit and crew responses.",
      <Ticket work={work} />,
      "View assignments",
      "assignments",
    );
  const member = s.team.find((m) => "crew-" + m.id === view);
  if (member)
    return guide(
      member.name,
      "These jobs are linked to this professional’s card.",
      s.jobs.filter((j) => j.crew.includes(member.id)).map((j) => <Ticket work={j} key={j.id} />),
      "Back to RobIndex",
      "robindex",
    );
  switch (view) {
    case "clients":
      return guide(
        "New client",
        "Robin starts with Dana’s contact details and a note for scheduling.",
        <Contact />,
        "Save sample client",
        "saved",
      );
    case "saved":
      return guide(
        "Clients",
        "Client saved successfully. Dana’s address is ready for the estimate.",
        <>
          <Contact />
          {saveClient()
            .clients.filter((c) => c.id !== client.id)
            .map((c) => (
              <Card key={c.id}>
                {c.name} · {c.address}
              </Card>
            ))}
        </>,
        "Start estimate for Dana",
        "estimate",
      );
    case "estimate":
      return guide(
        "New Estimates",
        "Dana’s address carries over from Clients. Measure the kitchen walls and choose the trades.",
        <>
          <Contact />
          <Card>
            <strong>{job.title}</strong>
            <p>{job.trades?.join(" · ")}</p>
            {s.estimates[0]!.measurements.map((m) => (
              <p key={m.id}>
                {m.label} · {m.length} × {m.width} ft
              </p>
            ))}
          </Card>
        </>,
        "Add materials and labor",
        "costs",
      );
    case "quote":
      return guide(
        "Quick Quote",
        "Use a fixed price for a smaller job at Dana’s saved address.",
        <>
          <Contact />
          <Card>Door repaint · {money(225)}</Card>
        </>,
        "Preview quick quote",
        "quoted",
      );
    case "quoted":
    case "costs": {
      const quick = view === "quoted";
      const draft = prepareEstimate(quick);
      return guide(
        quick ? "Quick Quote" : "Detailed estimate",
        quick
          ? "The quote uses the agreed price."
          : "Robin calculates the customer price from paint, crew hours and the target margin.",
        <Card>
          <strong>
            {draft.title} · {money(draft.total)}
          </strong>
          <SavedEstimateDetails estimate={draft} client={client} lang="en" />
        </Card>,
        quick ? "View client" : "Show approved job",
        quick ? "saved" : "approved",
      );
    }
    case "approved": {
      const { approved } = approveJob();
      return guide(
        "Approved estimate",
        "The scheduled job keeps the approved price. After the crew finishes, Robin can generate the invoice.",
        <>
          <Ticket work={approved} />
          <Card>Approved total · {money(approved.totalDue!)}</Card>
        </>,
        "Complete job and generate invoice",
        "invoice",
      );
    }
    case "invoice":
      return guide(
        "Invoice",
        "The completed job supplies the customer details and approved total. This sample stays here.",
        <Invoice />,
        "Return to dashboard",
        "overview",
      );
    case "robindex":
      return guide(
        "RobIndex",
        "Flip through the cards or choose a last initial. Open a card to see assigned work.",
        <Directory />,
        "View Ana’s jobs",
        "crew-m2",
      );
    case "schedule":
    case "calendar":
      return guide(
        "Calendar",
        "The kitchen repaint is selected. Choose a day to review scheduled work.",
        <Calendar />,
        "Open kitchen job ticket",
        job.id,
      );
    case "updates":
      return guide(
        "Updates",
        "Follow the deck repair notice to its job ticket.",
        s.updates.map((u) => (
          <UpdateEntry key={u.id} title={u.text} at={u.at} unread={!u.read} lang="en" />
        )),
        "View deck repair",
        "j2",
      );
    case "assignments":
      return guide(
        "Assignments",
        "Compare pending responses with the accepted kitchen crew.",
        <Ticket work={s.jobs[1]!} />,
        "Review accepted assignments",
        job.id,
      );
    case "settings":
      return guide(
        "Settings",
        "Robin uses the business profile on customer documents.",
        <Card>
          <strong>{s.business.name}</strong>
          <p>{s.business.owner}</p>
          <p>{s.business.address}</p>
          <p>{s.business.email}</p>
          <p>{s.business.schedulingTimeZone}</p>
        </Card>,
        "Preview invoice header",
        "invoice",
      );
    case "messages":
    case "reply":
      return guide(
        "Messages",
        view === "reply"
          ? "Marcus confirms the tools for the deck repair."
          : "Review a sample crew conversation. No messages are sent.",
        <DemoMessages reply={view === "reply"} />,
        view === "reply" ? "View deck repair" : "Show sample reply",
        view === "reply" ? "j2" : "reply",
      );
    default:
      return (
        <Navigation.Provider value={openView}>
          <ContractorDash />
        </Navigation.Provider>
      );
  }
}

function Screen({ view }: { view: string }) {
  useLayoutEffect(() => {
    if (!frame) return;
    const tour = dialog?.querySelector<HTMLElement>("#introTour");
    frame.inert = !!tour && !tour.hidden;
    if (!frame.inert && dialog) {
      dialog.scrollTop =
        frame.getBoundingClientRect().top -
        dialog.getBoundingClientRect().top +
        dialog.scrollTop -
        dialog.querySelector(".modal-top")!.clientHeight;
    }
  });
  return (
    <>
      <PortalHeader />
      <Guide view={view} />
    </>
  );
}
function openView(view: string) {
  host?.parentElement
    ?.querySelectorAll<HTMLElement>("[data-view]")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset["view"] === (view === "calendar" ? "schedule" : view)),
    );
  app.render(<Screen key={view} view={view} />);
}
if (frame && host) {
  new ResizeObserver(() => {
    frame.style.height = Math.ceil(root.getBoundingClientRect().height) + "px";
  }).observe(root);
  const navigate = () => openView(host.dataset["view"] ?? "overview");
  window.addEventListener("showcase-view", navigate);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") dialog?.close();
  });
}
openView(host?.dataset["view"] ?? "overview");
