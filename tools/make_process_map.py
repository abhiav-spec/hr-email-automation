"""Generates docs/process-map-3d.svg: an isometric (3D) map of the HR email automation."""
import math, sys

OUT = sys.argv[1]
W, H = 1910, 1060
S = 108                      # grid cell size (iso units)
B = 62                       # block footprint half-size... full size
C30, S30 = math.cos(math.radians(30)), math.sin(math.radians(30))
OX, OY = 352, 318            # screen origin

def iso(x, y, z=0):
    return (OX + (x - y) * C30, OY + (x + y) * S30 - z)

def pts(p):
    return " ".join(f"{a:.1f},{b:.1f}" for a, b in p)

ACTORS = {
    "candidate": ("#DCEBFB", "#8DB8E8", "#5F93CF", "Candidate"),
    "hr":        ("#FCEBC8", "#F0C46A", "#D69E2E", "HR team"),
    "system":    ("#DDF3EC", "#8FD3BD", "#4FAE90", "Automation (Apps Script)"),
    "google":    ("#E4E9FB", "#A3B2EE", "#7286D6", "Google Calendar + Meet"),
    "approval":  ("#FBE1DA", "#EFA08C", "#D4705A", "HR manager approval"),
}

# id, grid x, grid y, height, actor, title lines
STEPS = [
    (1, 0, 0, 46, "candidate", ["Candidate applies", "Google Form"]),
    (2, 1.2, 0, 70, "system",    ["New row + ID", "instant email"]),
    (3, 2.4, 0, 56, "hr",        ["HR changes", "status"]),
    (4, 3.6, 0, 96, "system",    ["Timer every", "5 min"]),
    (5, 5.2, -1.5, 82, "google", ["Meet link +", "2 emails"]),
    (6, 6.6, -1.5, 52, "system", ["24 h", "reminder"]),
    (7, 5.2, 0.2, 64, "approval", ["Offer", "approval"]),
    (8, 6.6, 0.2, 64, "approval", ["Announcement", "approval"]),
    (9, 5.2, 1.9, 50, "hr",      ["Rejected / On hold", "/ Withdrawn"]),
    (10, 8.2, 0.2, 120, "system", ["Email log +", "6 PM summary"]),
]
EDGES = [(1, 2), (2, 3), (3, 4), (4, 5), (4, 7), (4, 9), (5, 6), (7, 8), (8, 10), (6, 10), (9, 10)]
# explicit ground routes (grid coords, in cells) for edges that turn
ROUTES = {
    (4, 5): [(3.6, 0), (4.4, 0), (4.4, -1.5), (5.2, -1.5)],
    (4, 7): [(3.6, 0), (4.4, 0), (4.4, 0.2), (5.2, 0.2)],
    (4, 9): [(3.6, 0), (4.4, 0), (4.4, 1.9), (5.2, 1.9)],
    (6, 10): [(6.6, -1.5), (8.2, -1.5), (8.2, 0.2)],
    (9, 10): [(5.2, 1.9), (8.2, 1.9), (8.2, 0.2)],
}

pos = {s[0]: s for s in STEPS}

def center(sid):
    _, gx, gy, *_ = pos[sid]
    return gx * S, gy * S

def block(x, y, h, actor):
    top, left, right, _ = ACTORS[actor]
    r = B / 2
    a, b, c, d = (x - r, y - r), (x + r, y - r), (x + r, y + r), (x - r, y + r)
    out = []
    # left face (along d-c), right face (along b-c)
    out.append(f'<polygon points="{pts([iso(*d), iso(*c), iso(*c, h), iso(*d, h)])}" fill="{left}" stroke="#ffffff" stroke-width="1.2"/>')
    out.append(f'<polygon points="{pts([iso(*b), iso(*c), iso(*c, h), iso(*b, h)])}" fill="{right}" stroke="#ffffff" stroke-width="1.2"/>')
    out.append(f'<polygon points="{pts([iso(*a, h), iso(*b, h), iso(*c, h), iso(*d, h)])}" fill="{top}" stroke="#ffffff" stroke-width="1.2"/>')
    return out

svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Segoe UI, Helvetica, Arial, sans-serif">',
       '<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
       '<path d="M0,0 L10,5 L0,10 z" fill="#5B6470"/></marker>'
       '<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>',
       f'<rect width="{W}" height="{H}" fill="#FBFAF7"/>',
       '<text x="48" y="62" font-size="30" font-weight="700" fill="#1F2933">HR recruitment email automation: process map</text>',
       '<text x="48" y="94" font-size="16" fill="#52606D">Atavishalla · Google Sheets + Apps Script · HR changes a status, the right emails go out by themselves</text>']

# ground slab
gx0, gy0, gx1, gy1 = -0.6 * S, -2.2 * S, 8.9 * S, 2.5 * S
T = 18
corners = [(gx0, gy0), (gx1, gy0), (gx1, gy1), (gx0, gy1)]
svg.append(f'<polygon points="{pts([iso(gx0, gy1, -T), iso(gx1, gy1, -T), iso(gx1, gy1), iso(gx0, gy1)])}" fill="#D9D4C7"/>')
svg.append(f'<polygon points="{pts([iso(gx1, gy0, -T), iso(gx1, gy1, -T), iso(gx1, gy1), iso(gx1, gy0)])}" fill="#C8C1B1"/>')
svg.append(f'<polygon points="{pts([iso(*p) for p in corners])}" fill="#EFEBE2" stroke="#E2DCCF"/>')
# grid lines on ground
for i in range(1, 10):
    xa = gx0 + i * S
    svg.append(f'<line x1="{iso(xa, gy0)[0]:.1f}" y1="{iso(xa, gy0)[1]:.1f}" x2="{iso(xa, gy1)[0]:.1f}" y2="{iso(xa, gy1)[1]:.1f}" stroke="#E6E1D6" stroke-width="1"/>')
for j in range(1, 5):
    ya = gy0 + j * S
    svg.append(f'<line x1="{iso(gx0, ya)[0]:.1f}" y1="{iso(gx0, ya)[1]:.1f}" x2="{iso(gx1, ya)[0]:.1f}" y2="{iso(gx1, ya)[1]:.1f}" stroke="#E6E1D6" stroke-width="1"/>')

# paths on the ground (L-shaped along grid where needed)
for a, b in EDGES:
    (ax, ay), (bx, by) = center(a), center(b)
    r = B / 2 + 8
    if (a, b) in ROUTES:
        route = [(u * S, v * S) for u, v in ROUTES[(a, b)]]
    else:
        route = [(ax, ay), (bx, by)]
    # trim ends
    def trim(p, q, d):
        dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy)
        return (p[0] + dx * d / L, p[1] + dy * d / L)
    route[0] = trim(route[0], route[1], r)
    route[-1] = trim(route[-1], route[-2], r)
    sp = [iso(*p) for p in route]
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in sp)
    svg.append(f'<path d="{d}" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linejoin="round"/>')
    svg.append(f'<path d="{d}" fill="none" stroke="#5B6470" stroke-width="2.6" stroke-dasharray="7 5" stroke-linejoin="round" marker-end="url(#ar)"/>')

# blocks back to front
labels = []
for sid, gx, gy, h0, actor, title in sorted(STEPS, key=lambda s: (s[1] + s[2], s[1])):
    h = h0 * 0.75
    x, y = gx * S, gy * S
    sx, sy = iso(x + 10, y + 10)
    svg.append(f'<ellipse cx="{sx:.1f}" cy="{sy + 6:.1f}" rx="56" ry="24" fill="#000" opacity="0.10" filter="url(#sh)"/>')
    svg += block(x, y, h, actor)
    tx, ty = iso(x, y, h)
    dark = ACTORS[actor][2]
    svg.append(f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="17" fill="#ffffff" stroke="{dark}" stroke-width="2.5"/>')
    svg.append(f'<text x="{tx:.1f}" y="{ty + 6:.1f}" font-size="17" font-weight="700" text-anchor="middle" fill="#1F2933">{sid}</text>')
    labels.append((tx, ty - 44, title, dark))

for tx, ty, title, dark in labels:
    wbox = max(len(t) for t in title) * 7.6 + 22
    svg.append(f'<rect x="{tx - wbox / 2:.1f}" y="{ty - 22:.1f}" width="{wbox:.1f}" height="42" rx="8" fill="#ffffff" stroke="{dark}" stroke-width="1.4" opacity="0.96"/>')
    svg.append(f'<text x="{tx:.1f}" y="{ty - 5:.1f}" font-size="13.5" font-weight="700" text-anchor="middle" fill="#1F2933">{title[0]}</text>')
    svg.append(f'<text x="{tx:.1f}" y="{ty + 12:.1f}" font-size="12.5" text-anchor="middle" fill="#3E4C59">{title[1]}</text>')

# legend
lx, ly = 48, 975
svg.append(f'<text x="{lx}" y="{ly - 18}" font-size="14" font-weight="700" fill="#1F2933">Who does each step</text>')
for i, (k, (top, left, right, name)) in enumerate(ACTORS.items()):
    x = lx + i * 205
    svg.append(f'<rect x="{x}" y="{ly}" width="22" height="22" rx="4" fill="{left}" stroke="{right}" stroke-width="1.5"/>')
    svg.append(f'<text x="{x + 30}" y="{ly + 16}" font-size="13.5" fill="#323F4B">{name}</text>')
svg.append(f'<text x="{lx}" y="{ly + 56}" font-size="12.5" fill="#7B8794">Dashed arrows show the order. Block height has no meaning beyond emphasis. Grey script columns are filled by the system, never by HR.</text>')

# side panel
px, py, pw = 1370, 130, 510
svg.append(f'<rect x="{px}" y="{py}" width="{pw}" height="800" rx="14" fill="#ffffff" stroke="#E4E7EB"/>')
svg.append(f'<text x="{px + 22}" y="{py + 36}" font-size="18" font-weight="700" fill="#1F2933">Step by step</text>')
DETAILS = [
    ("Candidate applies", "Fills the careers Google Form."),
    ("New row + instant email", "Gets ID ATV-001…; \"Application received\" sent at once.", "Same email + same role twice: flagged, no email."),
    ("HR changes status", "In the Candidates tab. 2-minute undo window."),
    ("Timer every 5 minutes", "Sends the right email for the new status:", "2 to 7 minutes after the change."),
    ("Round 1 / 2 / 3 Scheduled", "Calendar event + new Meet link. Candidate gets the", "invite; interviewer gets candidate details + CV."),
    ("24-hour reminder", "Hourly check; candidate reminded once per interview."),
    ("Selected – Offer", "Waits for offer_approved tick, then offer email."),
    ("New-joiner announcement", "Waits for announce_approved tick, then emails", "every active department list."),
    ("Rejected / On hold / Withdrawn", "Polite email; upcoming interview is cancelled."),
    ("Email log + daily summary", "Every send logged, no duplicates. HR gets a", "summary at 6 PM; errors alert the admin."),
]
y = py + 70
for i, d in enumerate(DETAILS, 1):
    actor = pos[i][4]
    svg.append(f'<circle cx="{px + 34}" cy="{y - 5}" r="13" fill="{ACTORS[actor][1]}"/>')
    svg.append(f'<text x="{px + 34}" y="{y}" font-size="13" font-weight="700" text-anchor="middle" fill="#1F2933">{i}</text>')
    svg.append(f'<text x="{px + 58}" y="{y}" font-size="14" font-weight="700" fill="#1F2933">{d[0]}</text>')
    for k, line in enumerate(d[1:]):
        svg.append(f'<text x="{px + 58}" y="{y + 19 + k * 17}" font-size="12.5" fill="#52606D">{line.replace("&", "&amp;")}</text>')
    y += 34 + 17 * len(d[1:]) + 18

svg.append('</svg>')
open(OUT, "w").write("\n".join(svg))
print("ok", OUT)
