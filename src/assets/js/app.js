const STORAGE_KEY = "nyc_rap_order";

/* localStorage helpers */

function getOrderItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setOrderItems(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}



function updateOrderPill() {
  const pill = document.querySelector("#orderCount");
  if (!pill) return;
  const items = getOrderItems();
  pill.textContent = String(items.length);
}

/* Object detail button - id/title/img - localStorage - order */

function setupOrderButtons() {
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-order-id]");
    if (!btn) return; 

    event.preventDefault();

    const id = btn.dataset.orderId;
    let title = btn.dataset.orderTitle || "";
    let img = btn.dataset.orderImg || "";


    if (!title) {
      const h1 = document.querySelector(".detail-info h1");
      if (h1) title = h1.textContent.trim();
    }


    if (!img) {
      const mediaImg = document.querySelector(".detail-media img");
      if (mediaImg) {
        img = mediaImg.getAttribute("src") || "";
      }
    }

    if (!id) {
      window.location.href = "/order/";
      return;
    }

    const items = getOrderItems();
   
    
    items.push({ id, title, img });
    setOrderItems(items);
    updateOrderPill();

    window.location.href = "/order/";
  });
}

/*  Order :render text interaction*/

function setupOrderPage() {
  const listEl = document.getElementById("orderList");
  const submitBtn = document.getElementById("submitOrder");
  const clearBtn = document.getElementById("clearOrder");
  const statusEl = document.getElementById("status");

  if (!listEl || !submitBtn || !clearBtn || !statusEl) return; 

  function renderOrderList() {
    const items = getOrderItems();
    listEl.innerHTML = "";

    if (!items.length) {
      const li = document.createElement("li");
      li.textContent = "No capabilities in your order yet.";
      listEl.appendChild(li);
      return;
    }

    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "order-item";

     
      const imgEl = document.createElement("img");

     
      let src = item.img || "";
      if (!src && item.id != null) {
       

        const code = String(item.id);
        src = `/assets/img/objects/${code}.png`;
      }

      imgEl.src = src;
      imgEl.alt = item.title || `Object #${item.id}`;
      imgEl.className = "order-thumb";
      li.appendChild(imgEl);

      
      const text = document.createElement("span");
      text.textContent = item.title
        ? `${item.title} (#${item.id})`
        : item.id;
      li.appendChild(text);

      listEl.appendChild(li);
    });
  }

  renderOrderList();

  submitBtn.addEventListener("click", () => {
    const items = getOrderItems();
    if (!items.length) {
      statusEl.textContent = "Your order is empty.";
      return;
    }
    statusEl.textContent = "Order submitted!";
  });

  clearBtn.addEventListener("click", () => {
    setOrderItems([]);
    updateOrderPill();
    renderOrderList();
    statusEl.textContent = "Order cleared.";
  });
}

/* Archive 
   Sorting archive by selection frequency. */

function setupArchivePage() {

  if (!document.body.classList.contains("page-archive")) return;

  const grid = document.querySelector(".page-archive .grid");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".card"));
  if (!cards.length) return;

  const items = getOrderItems();
  if (!items.length) return;


  const freqMap = new Map();
  items.forEach((item) => {
    const key = String(item.id);
    freqMap.set(key, (freqMap.get(key) || 0) + 1);
  });



  const cardData = cards.map((card, index) => {
    const href = card.getAttribute("href") || "";
    const match = href.match(/\/objects\/([^/]+)/);
    const id = match ? match[1] : "";
    const freq = freqMap.get(String(id)) || 0;

    return {
      card,
      id,
      freq,  
      index,  
    };
  });


  const hasAnyFreq = cardData.some((c) => c.freq > 0);
  if (!hasAnyFreq) return;


  cardData.sort((a, b) => {
    if (a.freq !== b.freq) return b.freq - a.freq; 
    return a.index - b.index;
  });


  cardData.forEach(({ card }) => {
    grid.appendChild(card);
  });
}

/* Dot background only on /objects/... */


function initDotBackground() {

  const enableDots =
    document.body.classList.contains("home") ||        
    document.body.classList.contains("page-archive") || 
    document.body.classList.contains("page-object") ||  
    document.body.classList.contains("page-order");     

  if (!enableDots) {

    return;
  }

  let canvas = document.getElementById("dot-bg");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "dot-bg";
    document.body.prepend(canvas);
  }

  const ctx = canvas.getContext("2d");

  let dots = [];
  const spacing = 40;        
  const baseRadius = 3;      
  const amplitudeMin = 0.5;  
  const amplitudeMax = 2.5;  
  const speedMin = 0.4;      
  const speedMax = 1.4;      

  function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    dots = [];
    const cols = Math.ceil(w / spacing) + 1;
    const rows = Math.ceil(h / spacing) + 1;
    const offsetX = spacing / 2;
    const offsetY = spacing / 2;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * spacing + offsetX;
        const py = y * spacing + offsetY;

        dots.push({
          x: px,
          y: py,
          base: baseRadius,
          amplitude:
            amplitudeMin + Math.random() * (amplitudeMax - amplitudeMin),
          speed: speedMin + Math.random() * (speedMax - speedMin),
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  function draw(time) {
    const t = time * 0.001;


    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);


    ctx.fillStyle = "#ff3b3b";

    for (const d of dots) {
      const r = d.base + Math.sin(t * d.speed + d.phase) * d.amplitude;
      const radius = Math.max(0.4, r);

      ctx.beginPath();
      ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  requestAnimationFrame(draw);
}



function initHomeBackground() {
  const body = document.body;
  if (!body.classList.contains("home")) return; 

  let canvas = document.getElementById("home-bg");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "home-bg";
    document.body.prepend(canvas);
  }

  const ctx = canvas.getContext("2d");

  let width, height;
  let particles = [];
  const COUNT = 9; // 9 object

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    const centerX = width * 0.7; 
    const centerY = height * 0.55;
    const baseOrbit = Math.min(width, height) * 0.18;

    particles = [];
    for (let i = 0; i < COUNT; i++) {
      const angle = (i / COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const radius = baseOrbit * (0.7 + Math.random() * 0.5);
      particles.push({
        baseAngle: angle,
        radius,
        size: 10 + Math.random() * 8,
        speed: 0.2 + Math.random() * 0.1,  
        phase: Math.random() * Math.PI * 2, 
      });
    }
  }

  window.addEventListener("resize", resize);
  resize();

  let mouseX = null;
  let mouseY = null;
  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function draw(time) {
    const t = time * 0.001;


    const grd = ctx.createRadialGradient(
      width * 0.3,
      height * 0.4,
      0,
      width * 0.3,
      height * 0.4,
      width * 0.9
    );
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(1, "#f2f2f2");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, width, height);

    const centerX = width * 0.7;
    const centerY = height * 0.55;

    particles.forEach((p) => {

      const angle = p.baseAngle + t * p.speed;
      const jitter = Math.sin(t * p.speed * 3 + p.phase) * 0.12;
      const r = p.radius * (1 + jitter);

      let x = centerX + Math.cos(angle) * r;
      let y = centerY + Math.sin(angle) * r;

      if (mouseX != null) {
        const dx = x - mouseX;
        const dy = y - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist < 160 && dist > 0.001) {
          const force = ((160 - dist) / 160) * 14; 
          x += (dx / dist) * force;
          y += (dy / dist) * force;
        }
      }

      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 59, 59, 0.16)";
      ctx.fill();

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(255, 59, 59, 0.85)";
      ctx.stroke();
    });

    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

/*  Home page hotspots */

function initHomeHotspots() {
 
  if (!document.body.classList.contains("home")) return;

  const canvas = document.getElementById("homeDots");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  const OBJECTS = [
    { id: 1, code: "001", img: "/assets/img/objects/1.png" },
    { id: 2, code: "002", img: "/assets/img/objects/2.png" },
    { id: 3, code: "003", img: "/assets/img/objects/3.png" },
    { id: 4, code: "004", img: "/assets/img/objects/4.png" },
    { id: 5, code: "005", img: "/assets/img/objects/5.png" },
    { id: 6, code: "006", img: "/assets/img/objects/6.png" },
    { id: 7, code: "007", img: "/assets/img/objects/7.png" },
    { id: 8, code: "008", img: "/assets/img/objects/8.png" },
    { id: 9, code: "009", img: "/assets/img/objects/9.png" }
  ];

  let gridDots = [];
  let hotspots = [];
  let hovered = null; 

  let previewEl = null;
  function ensurePreviewEl() {
    if (previewEl) return previewEl;
    previewEl = document.createElement("div");
    previewEl.className = "home-preview";
    previewEl.style.display = "none";

    const codeDiv = document.createElement("div");
    codeDiv.className = "home-preview-code";
    previewEl.appendChild(codeDiv);

    const img = document.createElement("img");
    previewEl.appendChild(img);

    document.body.appendChild(previewEl);
    return previewEl;
  }

  function setPreview(h) {
    const el = ensurePreviewEl();
    if (!h) {
      el.style.display = "none";
      return;
    }
    el.style.display = "block";
    el.querySelector(".home-preview-code").textContent = h.code;
    el.querySelector("img").src = h.img;

    const rect = canvas.getBoundingClientRect();
    const px = rect.left + h.x;
    const py = rect.top + h.y;
    el.style.left = px + "px";
    el.style.top = py + "px";
  }


  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    canvas.width = width;
    canvas.height = height;

    const spacing = 40;
    gridDots = [];
    for (let y = spacing / 2; y < height; y += spacing) {
      for (let x = spacing / 2; x < width; x += spacing) {
        gridDots.push({ x, y });
      }
    }

    // random 9
    const available = gridDots.slice();
    hotspots = [];
    for (let i = 0; i < OBJECTS.length && available.length; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const pos = available.splice(idx, 1)[0];
      hotspots.push({
        ...OBJECTS[i],
        x: pos.x,
        y: pos.y
      });
    }

    draw();
  }

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);


    ctx.fillStyle = "rgba(255, 92, 92, 0.35)";
    gridDots.forEach((d) => {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });


    hotspots.forEach((h) => {
      const isHover = hovered && hovered.id === h.id;
      const r = isHover ? 7 : 5;

      if (isHover) {
        ctx.beginPath();
        ctx.arc(h.x, h.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 92, 92, 0.6)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isHover ? "#ff5c5c" : "#ff8b8b";
      ctx.fill();
    });
  }

  function nearestHotspot(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const threshold = 70;
    const thresholdSq = threshold * threshold;

    let best = null;
    let bestDist = Infinity;

    hotspots.forEach((h) => {
      const dx = h.x - x;
      const dy = h.y - y;
      const distSq = dx * dx + dy * dy;
      if (distSq < thresholdSq && distSq < bestDist) {
        bestDist = distSq;
        best = h;
      }
    });

    return best;
  }

  function handleMove(clientX, clientY) {
    const h = nearestHotspot(clientX, clientY);
    if (h && (!hovered || hovered.id !== h.id)) {
      hovered = h;
      setPreview(hovered);
      draw();
    } else if (!h && hovered) {
      hovered = null;
      setPreview(null);
      draw();
    }
  }

  canvas.addEventListener("mousemove", (e) => {
    handleMove(e.clientX, e.clientY);
  });

  canvas.addEventListener("mouseleave", () => {
    hovered = null;
    setPreview(null);
    draw();
  });

  // random click---order
  canvas.addEventListener("click", () => {
    if (hovered) {
      window.location.href = "/objects/";
    }
  });


  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (!t) return;
    handleMove(t.clientX, t.clientY);
  });

  canvas.addEventListener("touchend", () => {
    
  });

  window.addEventListener("resize", resize);
  resize();
}



document.addEventListener("DOMContentLoaded", () => {
  updateOrderPill();
  setupOrderButtons();
  setupOrderPage();
  setupArchivePage();

  initHomeBackground(); 
  initDotBackground();  
  initHomeHotspots();  
});
