import React, { useState, useEffect } from "react";
import "./AdminDashboard.css";
import { useOrders } from "./OrderContext.jsx";
import { useComplaints } from "./ComplaintContext.jsx";
import {
    LayoutDashboard, Users, Store, Bike, ShoppingBag, Star,
    BarChart3, LogOut, Menu, X, Bell, Wallet, AlertCircle,
    Search, ArrowLeft
} from "lucide-react";

const ADMIN_API = "https://java-production-56027c51.up.railway.app/api/admin";
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("cc_token")}` });

function AdminDashboard({ onLogout }) {
    const [activePage, setActivePage] = useState("Overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [search, setSearch] = useState("");

    const { orders } = useOrders();
    const { items: issues, setStatus } = useComplaints();
    const complaints = issues.filter(i => i.type === "COMPLAINT");
    const payments = issues.filter(i => i.type === "PAYMENT");

    const [customers, setCustomers] = useState([]);
    const [restaurants, setRestaurants] = useState([]);
    const [partners, setPartners] = useState([]);
    const [reviews, setReviews] = useState([]);

    const loadUsers = async (role, setter) => {
        try {
            const res = await fetch(`${ADMIN_API}/users?role=${role}`, { headers: authHeaders() });
            if (res.ok) setter(await res.json());
        } catch { /* ignore */ }
    };

    useEffect(() => {
        const load = async () => {
            if (!localStorage.getItem("cc_token")) return;
            loadUsers("customer", setCustomers);
            loadUsers("owner", setRestaurants);
            loadUsers("delivery", setPartners);
            try {
                const res = await fetch("https://java-production-56027c51.up.railway.app/api/reviews", { headers: authHeaders() });
                if (res.ok) setReviews(await res.json());
            } catch { /* ignore */ }
        };
        load();
        const t = setInterval(load, 10000);
        return () => clearInterval(t);
    }, []);

    const toggleActive = async (user, setter) => {
        try {
            const res = await fetch(`${ADMIN_API}/users/${user.id}/active`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...authHeaders() },
                body: JSON.stringify({ active: !user.active })
            });
            if (!res.ok) throw new Error();
            setter(prev => prev.map(x => (x.id === user.id ? { ...x, active: !x.active } : x)));
        } catch {
            alert("Update failed.");
        }
    };

    const avgRating = reviews.length
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : "0.0";

    const menuItems = [
        { name: "Overview", icon: LayoutDashboard },
        { name: "Customers", icon: Users },
        { name: "Restaurants", icon: Store },
        { name: "Delivery Partners", icon: Bike },
        { name: "Orders", icon: ShoppingBag },
        { name: "Reviews & Feedback", icon: Star },
        { name: "Complaints & Payment Issues", icon: AlertCircle },
        { name: "Reports", icon: BarChart3 }
    ];

    const totalRevenue = orders
        .filter(o => o.paymentStatus === "Paid" && o.status !== "Cancelled")
        .reduce((sum, o) => sum + o.amount, 0);

    const statusClass = status => {
        if (["Active", "Approved", "Online", "Delivered", "Paid", "Resolved"].includes(status)) return "ad-green";
        if (["New", "Pending", "Preparing", "Ready", "Picked Up", "On The Way", "Reviewing", "Offline"].includes(status)) return "ad-orange";
        return "ad-red";
    };

    const badge = status => <span className={`ad-status ${statusClass(status)}`}>{status}</span>;

    const renderTable = (headers, rows) => (
        <div className="ad-table-wrap">
            <table className="ad-table">
                <thead>
                    <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>{rows}</tbody>
            </table>
        </div>
    );

    const renderOrdersTable = list => (
        <>
            {renderTable(
                ["Order ID", "Customer", "Restaurant", "Amount", "Payment", "Status"],
                list.map(o => (
                    <tr key={o.id}>
                        <td><strong>{o.id}</strong></td>
                        <td>{o.customer}</td>
                        <td>{o.restaurant}</td>
                        <td>₹{o.amount}</td>
                        <td>{badge(o.paymentStatus)}</td>
                        <td>{badge(o.status)}</td>
                    </tr>
                ))
            )}
            {list.length === 0 && <p className="ad-empty">No orders yet.</p>}
        </>
    );

    const renderIssueButtons = item => (
        <div className="ad-issue-actions">
            <button onClick={() => setStatus(item.id, "Reviewing")}>Review</button>
            <button onClick={() => setStatus(item.id, "Resolved")}>Resolve</button>
            <button onClick={() => setStatus(item.id, "Rejected")}>Reject</button>
        </div>
    );

    const renderContent = () => {
        const q = search.toLowerCase();

        if (activePage === "Customers") {
            const filtered = customers.filter(c =>
                `${c.name} ${c.email} ${c.phone || ""}`.toLowerCase().includes(q));
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Customer Management</h3><p>Manage customer accounts</p></div>
                        <span>{customers.length} Customers</span>
                    </div>
                    {renderTable(["Customer", "Email", "Phone", "Orders", "Status", "Action"],
                        filtered.map(c => (
                            <tr key={c.id}>
                                <td><strong>{c.name}</strong></td>
                                <td>{c.email}</td>
                                <td>{c.phone}</td>
                                <td>{c.orders}</td>
                                <td>{badge(c.active ? "Active" : "Blocked")}</td>
                                <td>
                                    <button className="ad-small-btn" onClick={() => toggleActive(c, setCustomers)}>
                                        {c.active ? "Block" : "Activate"}
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                    {filtered.length === 0 && <p className="ad-empty">No customers found.</p>}
                </section>
            );
        }

        if (activePage === "Restaurants") {
            const filtered = restaurants.filter(r =>
                `${r.restaurant} ${r.name} ${r.email}`.toLowerCase().includes(q));
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Restaurant Management</h3><p>Approve and manage restaurants</p></div>
                        <span>{restaurants.length} Restaurants</span>
                    </div>
                    {renderTable(["Restaurant", "Owner", "Email", "Orders", "Status", "Action"],
                        filtered.map(r => (
                            <tr key={r.id}>
                                <td><strong>{r.restaurant}</strong></td>
                                <td>{r.name}</td>
                                <td>{r.email}</td>
                                <td>{r.orders}</td>
                                <td>{badge(r.active ? "Approved" : "Blocked")}</td>
                                <td>
                                    <button className="ad-small-btn" onClick={() => toggleActive(r, setRestaurants)}>
                                        {r.active ? "Block" : "Approve"}
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                    {filtered.length === 0 && <p className="ad-empty">No restaurants found.</p>}
                </section>
            );
        }

        if (activePage === "Delivery Partners") {
            const filtered = partners.filter(p =>
                `${p.name} ${p.email} ${p.phone || ""}`.toLowerCase().includes(q));
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Delivery Partners</h3><p>Manage delivery partner accounts</p></div>
                        <span>{partners.length} Partners</span>
                    </div>
                    {renderTable(["Partner", "Email", "Phone", "Deliveries", "Status", "Action"],
                        filtered.map(p => (
                            <tr key={p.id}>
                                <td><strong>{p.name}</strong></td>
                                <td>{p.email}</td>
                                <td>{p.phone}</td>
                                <td>{p.deliveries}</td>
                                <td>{badge(p.active ? "Active" : "Blocked")}</td>
                                <td>
                                    <button className="ad-small-btn" onClick={() => toggleActive(p, setPartners)}>
                                        {p.active ? "Block" : "Activate"}
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                    {filtered.length === 0 && <p className="ad-empty">No partners found.</p>}
                </section>
            );
        }

        if (activePage === "Orders") {
            const filtered = orders.filter(o =>
                `${o.id} ${o.customer} ${o.restaurant}`.toLowerCase().includes(q));
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Order Management</h3><p>All platform orders</p></div>
                        <span>{orders.length} Orders</span>
                    </div>
                    {renderOrdersTable(filtered)}
                </section>
            );
        }

        if (activePage === "Reviews & Feedback") {
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Reviews & Feedback</h3><p>Customer ratings and comments</p></div>
                        <span>Avg {avgRating} ★</span>
                    </div>
                    {reviews.length === 0 && <p className="ad-empty">No reviews yet.</p>}
                    {reviews.map(r => (
                        <div className="ad-review" key={r.id}>
                            <div className="ad-review-top">
                                <strong>{r.customerName || "Customer"} → {r.restaurant}</strong>
                                <span>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                            </div>
                            <p>{r.comment || "No comment"}</p>
                        </div>
                    ))}
                </section>
            );
        }

        if (activePage === "Complaints & Payment Issues") {
            return (
                <div className="ad-complaints-page">
                    <section className="ad-panel">
                        <div className="ad-panel-heading">
                            <div><h3>Customer Complaints</h3><p>Review complaints and submitted proof</p></div>
                            <span>{complaints.length} Complaints</span>
                        </div>
                        {complaints.length === 0 && <p className="ad-empty">No complaints.</p>}
                        {complaints.map(item => (
                            <div className="ad-issue-card" key={item.id}>
                                <div className="ad-issue-top">
                                    <strong>CMP{item.id}</strong>
                                    {badge(item.status)}
                                </div>
                                <h4>{item.reason}</h4>
                                <p>{item.description}</p>
                                <div className="ad-issue-details">
                                    <span>Customer: <b>{item.customerName}</b></span>
                                    <span>Order: <b>{item.orderId}</b></span>
                                </div>
                                <div className="ad-proof">
                                    <strong>Complaint Proof</strong>
                                    {item.proof
                                        ? <img src={item.proof} alt="proof" style={{ maxWidth: 160, borderRadius: 8 }} />
                                        : <span>No proof uploaded</span>}
                                </div>
                                {renderIssueButtons(item)}
                            </div>
                        ))}
                    </section>

                    <section className="ad-panel">
                        <div className="ad-panel-heading">
                            <div><h3>Payment Issues</h3><p>Verify transactions, proof and refunds</p></div>
                            <span>{payments.length} Issues</span>
                        </div>
                        {payments.length === 0 && <p className="ad-empty">No payment issues.</p>}
                        {payments.map(item => (
                            <div className="ad-issue-card" key={item.id}>
                                <div className="ad-issue-top">
                                    <strong>PAY{item.id}</strong>
                                    {badge(item.status)}
                                </div>
                                <h4>{item.reason}</h4>
                                <p>{item.description}</p>
                                <div className="ad-issue-details">
                                    <span>Customer: <b>{item.customerName}</b></span>
                                    <span>Order: <b>{item.orderId}</b></span>
                                    <span>Amount: <b>₹{item.amount}</b></span>
                                    <span>Transaction ID: <b>{item.transactionId}</b></span>
                                </div>
                                <div className="ad-proof">
                                    <strong>Payment Screenshot / Proof</strong>
                                    {item.proof
                                        ? <img src={item.proof} alt="proof" style={{ maxWidth: 160, borderRadius: 8 }} />
                                        : <span>No payment proof uploaded</span>}
                                </div>
                                {renderIssueButtons(item)}
                            </div>
                        ))}
                    </section>
                </div>
            );
        }

        if (activePage === "Reports") {
            return (
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Reports & Analytics</h3><p>Platform summary</p></div>
                    </div>
                    <div className="ad-report-grid">
                        <div><span>Total Orders</span><strong>{orders.length}</strong></div>
                        <div><span>Delivered</span><strong>{orders.filter(o => o.status === "Delivered").length}</strong></div>
                        <div><span>Cancelled</span><strong>{orders.filter(o => o.status === "Cancelled").length}</strong></div>
                        <div><span>Revenue</span><strong>₹{totalRevenue}</strong></div>
                        <div><span>Customers</span><strong>{customers.length}</strong></div>
                        <div><span>Restaurants</span><strong>{restaurants.length}</strong></div>
                        <div><span>Partners</span><strong>{partners.length}</strong></div>
                        <div><span>Open Issues</span><strong>{issues.filter(i => i.status === "Pending" || i.status === "Reviewing").length}</strong></div>
                    </div>
                </section>
            );
        }

        return (
            <>
                <div className="ad-stats-grid">
                    <div className="ad-stat-card"><Users /><span>Customers</span><strong>{customers.length}</strong></div>
                    <div className="ad-stat-card"><Store /><span>Restaurants</span><strong>{restaurants.length}</strong></div>
                    <div className="ad-stat-card"><ShoppingBag /><span>Orders</span><strong>{orders.length}</strong></div>
                    <div className="ad-stat-card"><Wallet /><span>Revenue</span><strong>₹{totalRevenue}</strong></div>
                </div>
                <section className="ad-panel">
                    <div className="ad-panel-heading">
                        <div><h3>Recent Orders</h3><p>Latest platform orders</p></div>
                        <span>{orders.length} Orders</span>
                    </div>
                    {renderOrdersTable(orders.slice(0, 5))}
                </section>
            </>
        );
    };

    return (
        <div className="ad-layout">
            <aside className={`ad-sidebar ${sidebarOpen ? "open" : ""}`}>
                <div className="ad-brand">
                    <div className="ad-brand-icon">🍴</div>
                    <div><strong>CARVING-CATCH</strong><small>Admin Panel</small></div>
                    <button className="ad-close-menu" onClick={() => setSidebarOpen(false)}><X /></button>
                </div>

                <p className="ad-menu-label">MAIN MENU</p>
                <nav className="ad-nav">
                    {menuItems.map(item => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.name}
                                className={activePage === item.name ? "active" : ""}
                                onClick={() => {
                                    setActivePage(item.name);
                                    setSidebarOpen(false);
                                    setSearch("");
                                }}
                            >
                                <Icon size={19} /> {item.name}
                            </button>
                        );
                    })}
                </nav>

                <button className="ad-logout" onClick={onLogout}>
                    <LogOut size={19} /> Logout
                </button>
            </aside>

            {sidebarOpen && (
                <button className="ad-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />
            )}

            <main className="ad-main">
                <header className="ad-topbar">
                    <button className="ad-menu-toggle" onClick={() => setSidebarOpen(true)}>
                        <Menu />
                    </button>

                    <div className="ad-top-title">
                        <h2>{activePage}</h2>
                        <p>Welcome back, Admin</p>
                    </div>

                    <div className="ad-top-actions">
                        <div className="ad-search">
                            <Search size={17} />
                            <input
                                placeholder="Search..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                        <button className="ad-bell"><Bell size={20} /></button>
                        <button className="ad-back-btn" onClick={onLogout}>
                            <ArrowLeft size={17} /> Back
                        </button>
                    </div>
                </header>

                <section className="ad-content">
                    <div className="ad-welcome">
                        <div>
                            <h1>{activePage === "Overview" ? "Admin Overview" : activePage}</h1>
                            <p>Manage the whole platform in one place.</p>
                        </div>
                        <span className="ad-admin-tag">Admin</span>
                    </div>
                    {renderContent()}
                </section>
            </main>
        </div>
    );
}

export default AdminDashboard;