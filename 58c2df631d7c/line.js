// Local simulation only. One frame stream drives both views.
(() => {
  const el = (id) => document.getElementById(id);
  const buttons = (name, fn) =>
    document
      .querySelectorAll("[data-" + name + "]")
      .forEach((b) => (b.onclick = () => fn(b.dataset[name], b)));
  const select = (name, value) =>
    document
      .querySelectorAll("[data-" + name + "]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset[name] === value)),
      );
  let current,
    viewer,
    loading,
    events = [],
    out = [],
    focus = "Line",
    page = "hmi",
    stamp = 0,
    signature = "";
  function status(message) {
    el("render-state").textContent = message;
  }
  function notice(message) {
    el("notice").hidden = !message;
    el("notice").textContent = message;
  }
  buttons("view", async (name) => {
    page = name;
    select("view", name);
    el("flutter-host").classList.toggle("behind", name !== "hmi");
    el("flutter-host").inert = name !== "hmi";
    el("line").hidden = name !== "line";
    el("mes").hidden = name !== "mes";
    if (name === "mes") history();
    if (name === "line" && !loading) {
      loading = true;
      status("Loading line…");
      try {
        viewer = await (await import("./viewer.js")).view(el("plant"), status);
        viewer.focus(focus);
        if (current) viewer.update(current);
      } catch (e) {
        console.error(e);
        status("3D unavailable · Use HMI or MES trace. WebGL 2 is required.");
      }
    }
  });
  buttons("focus", (name) => {
    focus = name;
    select("focus", name);
    viewer?.focus(name);
  });
  el("tools").onclick = () => {
    const panel = el("scenarios");
    panel.hidden = !panel.hidden;
    el("tools").setAttribute("aria-expanded", String(!panel.hidden));
  };
  buttons("command", (cmd) => window.fraktalScenario?.(cmd));
  function filter(value) {
    el("filter").value = value;
    history();
  }
  el("filter").oninput = () => history();
  el("reset-filter").onclick = () => filter("");
  function history() {
    if (!current) return;
    const key = el("filter").value.toLowerCase().trim();
    const rows = events.filter((row) =>
      row.slice(0, 8).join(" ").toLowerCase().includes(key),
    );
    el("queue").textContent =
      `${current.offline ? "Offline · results queued" : "Online"}   /   ${current.pending} pending   /   ${rows.length} recent operations   ·   Select a completed part above to trace its route.`;
    const sig = JSON.stringify([key, out, events]);
    if (sig === signature) return;
    signature = sig;
    el("receipts").replaceChildren(
      ...out.map(([serial, uid, result]) => {
        const button = document.createElement("button");
        button.textContent = serial + " · " + result.toUpperCase();
        button.title = uid;
        button.setAttribute(
          "aria-pressed",
          String(key === serial.toLowerCase()),
        );
        button.onclick = () => filter(serial);
        return button;
      }),
    );
    document.querySelector("tbody").replaceChildren(
      ...rows.map(
        ([serial, uid, wp, result, reason, order, lot, rev, values, date]) => {
          const tr = document.createElement("tr");
          tr.className = result;
          for (const value of [
            date.slice(11, 19),
            serial + " / " + uid,
            wp,
            result.toUpperCase() + (reason ? " #" + reason : ""),
            values.map(([k, v, u]) => k + " " + v + " " + u).join("  ·  "),
            [order, lot, rev].join(" / "),
          ]) {
            const td = document.createElement("td");
            td.textContent = value;
            tr.append(td);
          }
          return tr;
        },
      ),
    );
  }
  window.fraktalFrame = (json) => {
    const f = JSON.parse(json);
    if (f.v !== 1) return;
    stamp = performance.now();
    current = f;
    if (f.events) {
      events = f.events;
      out = f.out;
    }
    el("counts").textContent =
      `${f.model}  ·  ${f.ok} OK  /  ${f.nok} NOK  ·  MES ${f.offline ? "offline" : "online"}`;
    el("network").dataset.command = f.offline ? "online" : "offline";
    el("network").textContent = f.offline ? "Reconnect MES" : "Disconnect MES";
    for (const b of document.querySelectorAll("[data-command]")) {
      const c = b.dataset.command;
      b.disabled =
        c === "start"
          ? f.running || !!f.fault
          : c === "reset"
            ? !f.fault || f.jam
            : c === "clear"
              ? !f.armed && !f.jam
              : c === "jam"
                ? f.armed || f.jam || !!f.fault
                : false;
    }
    notice(
      [
        f.fault
          ? f.fault +
            (f.jam
              ? " · Clear obstruction, reset alarm, then start 1000"
              : " · Reset alarm, then start 1000")
          : f.jam
            ? "Clamp obstructed"
            : f.armed
              ? "Next clamp will jam"
              : !f.running
                ? "Station 1000 stopped"
                : "",
        f.next ? "Finishing batch before " + f.next : "",
        f.reject ? "Next vision check will fail" : "",
        f.miss ? "RFID retry" : "",
        f.ack === "armed" ? "Next MES receipt will be lost" : f.ack === "retry" ?
          "Receipt lost · retry pending" : f.ack === "confirmed" ?
          "Receipt confirmed · duplicate ignored" : "",
        f.offline ? "MES offline · " + f.pending + " queued" : "",
      ]
        .filter(Boolean)
        .join("   /   "),
    );
    if (page === "mes") history();
    if (page === "line") {
      const ops = Object.entries(f.ops).filter(
        ([i, [a]]) =>
          a &&
          (focus === "Line" ||
            (Number(i) < 6 ? "800" : Number(i) === 6 ? "900" : "1000") ===
              focus),
      );
      el("operation").textContent =
        ops
          .map(
            ([i, [a, , n]]) =>
              `${i < 6 ? "800." + (i - 1) : i == 6 ? "900.1" : "1000." + (i - 6)}  ${a}${i == 6 && n && n < 5 ? " " + n : ""}`,
          )
          .join("   /   ") ||
        "8 RFID carriers · Drag to orbit · Scroll to zoom";
    }
    viewer?.update(f);
  };
  setInterval(() => {
    if (stamp && !document.hidden && performance.now() - stamp > 3000)
      notice("Simulation paused · last received frame");
  }, 1500);
})();
