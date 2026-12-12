(() => {
  "use strict";

  const config = {
    donation: {
      title: "Donation Fund Request",
      labels: ["Pledged amount", "Amount received", "Pending donation"],
      image: "payment-request-donation.png"
    },
    temple: {
      title: "Temple Fund Request",
      labels: ["Remaining principal", "Interest due", "Total due"],
      image: "payment-request-temple.png"
    }
  };
  const images = new URL("../images/", document.currentScript.src);
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
  });
  const istDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const displayDate = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium"
  });
  const bank = "Canara Bank • A/C 120042082389 • IFSC CNRB0013470";
  const payee = "Sri Rama Mandira Devasthana Charitable Trust";
  const upi = "342049698082389@cnrb";

  const dialog = document.createElement("dialog");
  dialog.className = "village-payment-request";
  dialog.setAttribute("aria-labelledby", "villagePaymentRequestTitle");
  dialog.innerHTML = `
    <div class="village-payment-request-heading">
      <h2 id="villagePaymentRequestTitle"></h2>
      <form method="dialog"><button type="submit" autofocus>Close</button></form>
    </div>
    <p role="status" aria-live="polite"></p>
    <div class="village-payment-request-actions">
      <button type="button" data-copy>Copy message</button>
      <button type="button" data-save>Download PNG</button>
      <button type="button" data-share>Share PNG</button>
    </div>
    <img hidden alt="">
  `;
  document.body.append(dialog);

  const heading = dialog.querySelector("h2");
  const status = dialog.querySelector('[role="status"]');
  const preview = dialog.querySelector("img");
  const copy = dialog.querySelector("[data-copy]");
  const save = dialog.querySelector("[data-save]");
  const share = dialog.querySelector("[data-share]");
  let active = null;

  function today() {
    const parts = Object.fromEntries(istDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function clear() {
    if (active?.url) URL.revokeObjectURL(active.url);
    active = null;
    preview.hidden = true;
    preview.removeAttribute("src");
    copy.disabled = save.disabled = share.disabled = true;
  }

  dialog.addEventListener("close", clear);

  function download() {
    if (!active?.file) return;
    const link = document.createElement("a");
    link.href = active.url;
    link.download = active.file.name;
    link.click();
  }

  save.addEventListener("click", download);
  copy.addEventListener("click", async () => {
    const request = active;
    if (!request?.file) return;
    try {
      await navigator.clipboard.writeText(request.message);
      if (active === request) status.textContent = "Message copied.";
    } catch {
      if (active === request) status.textContent = "Clipboard unavailable. Download or share the poster.";
    }
  });
  share.addEventListener("click", async () => {
    const request = active;
    if (!request?.file) return;
    const data = { title: request.title, files: [request.file] };
    try {
      if (navigator.share && navigator.canShare?.(data)) {
        await navigator.share(data);
        return;
      }
    } catch (error) {
      if (error.name === "AbortError") return;
    }
    if (active !== request) return;
    download();
    status.textContent = "PNG downloaded. Attach it in your individual WhatsApp chat.";
  });

  async function open({ type, date, id, name, amounts }) {
    clear();
    const { title, labels, image } = config[type];
    const dated = displayDate.format(new Date(date + "T00:00:00+05:30"));
    const values = amounts.map(value => money.format(Number(value)));
    const message = [
      title, `నమస్కారం ${name} గారు 🙏`, `As of ${dated} (IST)`,
      ...labels.map((label, index) => `${label}: ${values[index]}`),
      `Payment reference: ${id}`, payee, bank, `UPI ID: ${upi}`
    ].join("\n");

    const request = { title, message };
    active = request;
    heading.textContent = title;
    status.textContent = "Preparing poster…";
    if (!dialog.open) dialog.showModal();

    try {
      const background = new Image();
      background.src = new URL(image, images).href;
      await background.decode();
      if (active !== request) return;

      const canvas = document.createElement("canvas");
      canvas.width = background.naturalWidth;
      canvas.height = background.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(background, 0, 0);

      function replaceText(text, left, top, width, height, options) {
        const { background, color, size, bold = false, right = false } = options;
        context.fillStyle = background;
        context.fillRect(left, top, width, height);
        context.fillStyle = color;
        context.font = `${bold ? "bold " : ""}${size}px system-ui, sans-serif`;
        context.textAlign = right ? "right" : "left";
        context.textBaseline = "middle";
        const padding = 4;
        context.fillText(text, right ? left + width - padding : left + padding, top + height / 2, width - 2 * padding);
      }

      const body = { background: "#FFFAEC", color: "#113F32" };
      replaceText(name, 78, 542, 924, 54, { ...body, size: 34, bold: true });
      replaceText(`As of  ${dated}  •  IST`, 78, 598, 924, 49, { ...body, size: 28 });
      values.forEach((value, index) => {
        const total = index === 2;
        replaceText(value, 720, 677 + index * 97, 259, 62, {
          background: total ? "#F4DFD6" : "#F4EBD5",
          color: total ? "#7C2B25" : "#113F32",
          size: 40, bold: true, right: true
        });
      });
      replaceText(id, 246, 1269, 460, 41, { background: "#FFFFFF", color: "#113F32", size: 21 });
      context.fillStyle = body.background;
      context.fillRect(291, 1334, 575, 46);

      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (active !== request) return;
      if (!blob) throw new Error("PNG export failed");
      request.file = new File([blob], `SRMDC-${type}-request-${date}.png`, { type: "image/png" });
      request.url = URL.createObjectURL(request.file);
      preview.src = request.url;
      preview.alt = message;
      preview.hidden = false;
      copy.disabled = save.disabled = share.disabled = false;
      status.textContent = "Review the recipient and amount before sharing.";
    } catch (error) {
      if (active === request) status.textContent = "Could not prepare the poster. Close this preview and try again.";
      console.error(error);
    }
  }

  window.SRMDCPaymentRequests = { open, today };
})();
