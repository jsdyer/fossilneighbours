import { findNearby } from "./nearby-model.mjs";
const el = (id) => document.getElementById("n-" + id);
const make = (tag, value = "") => {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
};
async function start() {
  const [rows, places] = await Promise.all(
    ["data/nearby.json", "nearby-places.json"].map(async (path) => {
      const res = await fetch("../" + path);
      if (!res.ok) throw Error("Failed source load");
      return res.json();
    }),
  );
  let matches = [],
    page = 0;
  const pageSize = 25;
  function setPlace(p) {
    el("place").value = p.slug;
    el("lat").value = p.latitude;
    el("lon").value = p.longitude;
    el("radius").value = p.radius;
  }
  const incoming = new URLSearchParams(location.search).get("place");
  setPlace(places.find((p) => p.slug === incoming) || places[0]);
  function render() {
    const shown = matches.slice(page * pageSize, (page + 1) * pageSize);
    const table = make("table"),
      head = make("thead"),
      headers = make("tr");
    for (const title of [
      "PBDB collection",
      "Distance (km)",
      "Published age (Ma)",
      "Occurrences",
      "Fossil names",
    ])
      headers.append(make("th", title));
    head.append(headers);
    table.append(head);
    const body = make("tbody");
    for (const { r, distance } of shown) {
      const tr = make("tr"),
        td = make("td"),
        a = make("a", r.name);
      a.href =
        "https://paleobiodb.org/data1.2/colls/single.json?vocab=pbdb&id=" +
        encodeURIComponent(r.id);
      td.append(
        a,
        make("small", [r.formation, r.province].filter(Boolean).join(" · ")),
      );
      const names = make("td");
      if (r.fossils.length) {
        const details = make("details");
        details.append(
          make(
            "summary",
            r.fossils[0][0] +
              (r.fossils.length > 1 ? " + " + (r.fossils.length - 1) : ""),
          ),
        );
        const list = make("ul");
        for (const [name, count] of r.fossils)
          list.append(make("li", name + " · " + count));
        details.append(list);
        names.append(details);
      } else {
        names.textContent = "No listed occurrences";
      }
      tr.append(
        td,
        make("td", distance.toFixed(1)),
        make("td", r.older + "–" + r.younger),
        make("td", r.count),
        names,
      );
      body.append(tr);
    }
    table.append(body);
    const scroll = make("div");
    scroll.className = "nearby-scroll";
    scroll.append(table);
    el("results").replaceChildren(scroll);
    el("prev").disabled = page === 0;
    el("next").disabled = (page + 1) * pageSize >= matches.length;
    const total = matches.reduce((n, x) => n + x.r.count, 0);
    el("status").textContent = matches.length
      ? `${matches.length.toLocaleString()} matching collections · ${total.toLocaleString()} occurrence records across those collections. Showing ${page * pageSize + 1}–${page * pageSize + shown.length}.`
      : "No collections match these filters. Increase the radius or clear the name and age.";
  }
  function search() {
    if (!document.getElementById("near-search").reportValidity()) return;
    matches = findNearby(rows, {
      lat: el("lat").valueAsNumber,
      lon: el("lon").valueAsNumber,
      radius: el("radius").valueAsNumber,
      age: el("age").value === "" ? null : el("age").valueAsNumber,
      query: el("query").value,
      sort: el("sort").value,
    });
    page = 0;
    render();
  }
  document.getElementById("near-search").addEventListener("submit", (e) => {
    e.preventDefault();
    search();
  });
  el("place").addEventListener("change", () => {
    const p = places.find((p) => p.slug === el("place").value);
    if (p) {
      setPlace(p);
      search();
    }
  });
  for (const id of ["lat", "lon"])
    el(id).addEventListener("input", () => {
      el("place").value = "";
    });
  el("prev").addEventListener("click", () => {
    page--;
    render();
  });
  el("next").addEventListener("click", () => {
    page++;
    render();
  });
  search();
}
start().catch(() => {
  el("status").textContent =
    "The full search data could not load. The linked locality profiles remain available.";
});
