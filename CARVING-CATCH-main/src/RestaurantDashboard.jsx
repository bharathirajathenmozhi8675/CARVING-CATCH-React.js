import React, { useState, useEffect } from "react";
import "./RestaurantDashboard.css";
import RestaurantProfile from "./RestaurantProfile.jsx";
import { useOrders } from "./OrderContext.jsx";
import { useFoods } from "./FoodContext.jsx";
import Stars from "./Stars.jsx";
import {
    LayoutDashboard, ShoppingBag, Utensils, Tags, ChefHat, Boxes,
    Star, BarChart3, LogOut, Bell, Search, Plus, Check, Clock,
    X, Menu, Trash2, Store, ArrowLeft
} from "lucide-react";

function RestaurantDashboard({ role = "owner", onLogout }) {
    const [activePage, setActivePage] = useState("Overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [reviews, setReviews] = useState([]);
   
    const { orders, updateOrderStatus: updateOrder } = useOrders();
    const { foods, updateFood, deleteFood: removeFood } = useFoods();

    const me = (() => {
        try { return JSON.parse(localStorage.getItem("cc_user")) || {}; }
        catch { return {}; }
    })();
    const profile = (() => {
        try { return JSON.parse(localStorage.getItem(`cc_restaurant_${me.id || "guest"}`)) || {}; }
        catch { return {}; }
    })();
    const restaurantName = profile.name || "My Restaurant";
    const restaurantPhoto = (() => {
        try { return localStorage.getItem(`cc_restaurant_photo_${me.id || "guest"}`) || ""; }
        catch { return ""; }
    })();

    // Profile / photo save aana udane dashboard refresh aagum
    const [, setProfileVersion] = useState(0);
    useEffect(() => {
        const refresh = () => setProfileVersion(v => v + 1);
        window.addEventListener("cc-profile-updated", refresh);
        return () => window.removeEventListener("cc-profile-updated", refresh);
    }, []);
    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch("https://java-production-56027c51.up.railway.app/api/restaurants/mine", {
                    headers: { Authorization: `Bearer ${localStorage.getItem("cc_token")}` }
                });
                if (!res.ok) return;
                const { ownerEmail, photo, ...details } = await res.json();
                localStorage.setItem(`cc_restaurant_${me.id || "guest"}`, JSON.stringify(details));
                localStorage.setItem(`cc_restaurant_photo_${me.id || "guest"}`, photo || "");
                window.dispatchEvent(new Event("cc-profile-updated"));
            } catch { /* ignore */ }
        };
        load();
    }, []);

    const initials = (me.name || "OW").slice(0, 2).toUpperCase();

    useEffect(() => {
        const load = async () => {
            const token = localStorage.getItem("cc_token");
            if (!token) return;
            try {
                const res = await fetch("https://java-production-56027c51.up.railway.app/api/reviews", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) setReviews(await res.json());
            } catch { /* ignore */ }
        };
        load();
        const t = setInterval(load, 10000);
        return () => clearInterval(t);
    }, []);

    const avgRating = reviews.length
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : "0.0";

    const menuItems = [
        { name: "Overview", icon: LayoutDashboard },
        { name: "Orders", icon: ShoppingBag },
        { name: "Food Menu", icon: Utensils },
        { name: "Categories", icon: Tags },
        { name: "Kitchen Status", icon: ChefHat },
        { name: "Inventory", icon: Boxes },
        { name: "Reviews", icon: Star },
        { name: "Reports", icon: BarChart3 },
        { name: "Restaurant Profile", icon: Store }
    ];

    const toggleFood = (food) => updateFood(food.id, { ...food, available: !food.available });

    const deleteFood = (id) => {
        if (window.confirm("Delete this food item?")) removeFood(id);
    };

    const filteredOrders = orders.filter(order =>
        `${order.id} ${order.customer} ${order.food}`.toLowerCase().includes(search.toLowerCase())
    );

    const filteredFoods = foods.filter(food =>
        `${food.name} ${food.category}`.toLowerCase().includes(search.toLowerCase())
    );

    const renderOrders = () => (
        <div className="rd-panel">
            <div className="rd-panel-heading">
                <div>
                    <h3>Recent Orders</h3>
                    <p>Manage and update customer orders</p>
                </div>
                <span className="rd-count">{orders.length} Orders</span>
            </div>

            <div className="rd-table-wrap">
                <table className="rd-table">
                    <thead>
                        <tr>
                            <th>Order ID</th><th>Customer</th><th>Food Item</th>
                            <th>Amount</th><th>Status</th><th>Update</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredOrders.map(order => (
                            <tr key={order.id}>
                                <td className="rd-order-id">{order.id}</td>
                                <td>{order.customer}</td>
                                <td>{order.food}</td>
                                <td>₹{order.amount}</td>
                                <td>
                                    <span className={`rd-status ${order.status.toLowerCase().replace(/\s+/g, "-")}`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td>
                                    <select
                                        value={order.status}
                                        onChange={e => updateOrder(order.id, e.target.value)}
                                    >
                                        <option>New</option>
                                        <option>Preparing</option>
                                        <option>Ready</option>
                                        <option>Cancelled</option>
                                        {["Picked Up", "On The Way", "Delivered"].includes(order.status) && (
                                            <option disabled>{order.status}</option>
                                        )}
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredOrders.length === 0 && <p className="rd-empty">No orders found.</p>}
            </div>
        </div>
    );

    const renderFoodMenu = () => (
        <div className="rd-panel">
            <div className="rd-panel-heading">
                <div>
                    <h3>Food Menu</h3>
                    <p>Manage your restaurant food items</p>
                </div>
                <button className="rd-primary-btn" onClick={() => setActivePage("Restaurant Profile")}>
                    <Plus size={17} /> Add Food
                </button>
            </div>

            <div className="rd-food-list">
                {filteredFoods.map(food => (
                    <div className="rd-food-row" key={food.id}>
                        <div className="rd-food-icon"><Utensils size={21} /></div>
                        <div className="rd-food-info">
                            <strong>{food.name}</strong>
                            <small>{food.category}</small>
                        </div>
                        <strong>₹{food.price}</strong>
                        <label className="rd-availability">
                            <input
                                type="checkbox"
                                checked={!!food.available}
                                onChange={() => toggleFood(food)}
                            />
                            {food.available ? "Available" : "Unavailable"}
                        </label>
                        <button className="rd-delete-btn" onClick={() => deleteFood(food.id)}>
                            <Trash2 size={17} />
                        </button>
                    </div>
                ))}
                {filteredFoods.length === 0 && <p className="rd-empty">No food items found.</p>}
            </div>
        </div>
    );

    const renderContent = () => {
        if (activePage === "Restaurant Profile") {
            return <RestaurantProfile onBack={() => setActivePage("Overview")} />;
        }
        if (activePage === "Orders") return renderOrders();
        if (activePage === "Food Menu") return renderFoodMenu();

        if (activePage === "Categories") {
            const cats = [...new Set(foods.map(f => f.category).filter(Boolean))];
            return (
                <div className="rd-panel">
                    <h3>Food Categories</h3>
                    <div className="rd-category-grid">
                        {cats.map(category => (
                            <div className="rd-category" key={category}>
                                <Tags size={22} />
                                <strong>{category}</strong>
                                <span>{foods.filter(f => f.category === category).length} items</span>
                            </div>
                        ))}
                    </div>
                    {cats.length === 0 && <p className="rd-empty">No categories yet.</p>}
                </div>
            );
        }

        if (activePage === "Kitchen Status") {
            return (
                <div className="rd-panel">
                    <h3>Kitchen Status</h3>
                    <p className="rd-muted">Update the current kitchen availability.</p>
                    <div className="rd-kitchen-status">
                        <ChefHat size={35} />
                        <div>
                            <strong>Kitchen is Open</strong>
                            <p>Orders can be prepared and accepted.</p>
                        </div>
                        <span className="rd-status delivered">Active</span>
                    </div>
                    <div className="rd-kitchen-stats">
                        <div><Clock /><strong>{orders.filter(o => o.status === "Preparing").length}</strong><span>Preparing</span></div>
                        <div><Check /><strong>{orders.filter(o => o.status === "Ready").length}</strong><span>Ready</span></div>
                        <div><X /><strong>{orders.filter(o => o.status === "Cancelled").length}</strong><span>Cancelled</span></div>
                    </div>
                </div>
            );
        }

        if (activePage === "Inventory") {
            return (
                <div className="rd-panel">
                    <h3>Inventory</h3>
                    <p className="rd-muted">Sample stock overview</p>
                    {["Chicken", "Cheese", "Vegetables", "Buns", "Potatoes"].map((item, index) => (
                        <div className="rd-inventory-row" key={item}>
                            <strong>{item}</strong>
                            <span>{[12, 8, 25, 30, 18][index]} units</span>
                            <span className={index === 1 ? "rd-low-stock" : "rd-stock-ok"}>
                                {index === 1 ? "Low Stock" : "In Stock"}
                            </span>
                        </div>
                    ))}
                </div>
            );
        }

        if (activePage === "Reviews") {
            return (
                <div className="rd-panel">
                    <div className="rd-panel-heading">
                        <div>
                            <h3>Reviews & Feedback</h3>
                            <p>{reviews.length} reviews</p>
                        </div>
                        <span className="rd-count">★ {avgRating} / 5</span>
                    </div>

                    {reviews.length === 0 && <p className="rd-empty">No reviews yet.</p>}

                    {reviews.map(r => (
                        <div className="rd-review" key={r.id}>
                            <div>
                                <strong>{r.customerName || "Customer"}</strong>
                                <p>{r.comment || "No comment"}</p>
                                <small style={{ color: "#aaa" }}>Order {r.orderId}</small>
                            </div>
                            <Stars value={r.rating} size={16} />
                        </div>
                    ))}
                </div>
            );
        }

        if (activePage === "Reports") {
            return (
                <div className="rd-panel">
                    <h3>Reports & Analytics</h3>
                    <div className="rd-report-grid">
                        <div><span>Total Orders</span><strong>{orders.length}</strong></div>
                        <div><span>Delivered Orders</span><strong>{orders.filter(o => o.status === "Delivered").length}</strong></div>
                        <div><span>Menu Items</span><strong>{foods.length}</strong></div>
                        <div><span>Available Items</span><strong>{foods.filter(f => f.available).length}</strong></div>
                    </div>
                </div>
            );
        }

        const revenue = orders
            .filter(o => o.status !== "Cancelled")
            .reduce((sum, o) => sum + o.amount, 0);

        return (
            <>
                <div className="rd-stats-grid">
                    <div className="rd-stat-card">
                        <span>Total Orders</span><ShoppingBag />
                        <strong>{orders.length}</strong>
                        <small>All orders</small>
                    </div>
                    <div className="rd-stat-card">
                        <span>Total Revenue</span><BarChart3 />
                        <strong>₹{revenue}</strong>
                        <small>Excluding cancelled</small>
                    </div>
                    <div className="rd-stat-card">
                        <span>Food Items</span><Utensils />
                        <strong>{foods.length}</strong>
                        <small>Menu items</small>
                    </div>
                    <div className="rd-stat-card">
                        <span>Average Rating</span><Star />
                        <strong>{avgRating}</strong>
                        <small>{reviews.length} reviews</small>
                    </div>
                </div>
                {renderOrders()}
            </>
        );
    };

    return (
        <div className="rd-layout">
            <aside className={`rd-sidebar ${sidebarOpen ? "open" : ""}`}>
                <div className="rd-brand">
                    <div className="rd-brand-icon">🍴</div>
                    <div><strong>CARVING-CATCH</strong><small>Restaurant Panel</small></div>
                    <button className="rd-close-menu" onClick={() => setSidebarOpen(false)}><X /></button>
                </div>

                <div className="rd-restaurant-info">
                    <div className="rd-restaurant-avatar">
                        {restaurantPhoto ? (
                            <img
                                src={restaurantPhoto}
                                alt=""
                                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }}
                            />
                        ) : "🍽️"}
                    </div>
                    <div>
                       <strong>{role === "kitchen" ? "Kitchen" : restaurantName}</strong>
<small>{role === "kitchen" ? `Owner: ${me.ownerEmail}` : (me.name || "Restaurant Owner")}</small>
                    </div>
                </div>

                <p className="rd-menu-label">MAIN MENU</p>
               <nav className="rd-nav">
    {menuItems
        .filter(item => role !== "kitchen" || !["Restaurant Profile", "Reviews"].includes(item.name))
        .map(item => {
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

                <button className="rd-logout" onClick={onLogout}>
                    <LogOut size={19} /> Logout
                </button>
            </aside>

            {sidebarOpen && (
                <button className="rd-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />
            )}

            <main className="rd-main">
                <header className="rd-topbar">
                    <button className="rd-menu-toggle" onClick={() => setSidebarOpen(true)}>
                        <Menu />
                    </button>

                    <div className="rd-page-title">
                        <h2>{activePage}</h2>
                        <p>Welcome back, {me.name || "Owner"}</p>
                    </div>

                    <div className="rd-top-actions">
                        <div className="rd-search">
                            <Search size={17} />
                            <input
                                placeholder="Search..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>

                        <button className="rd-bell"><Bell size={20} /></button>
                        <div className="rd-user-avatar">{initials}</div>

                        <button className="rd-back-btn" onClick={onLogout} title="Logout">
                            <ArrowLeft size={19} />
                            <span>Back</span>
                        </button>
                    </div>
                </header>

                <section className="rd-content">
                    <div className="rd-welcome">
                        <div>
                            <h1>{activePage === "Overview" ? "Restaurant Overview" : activePage}</h1>
                            <p>Manage your restaurant operations in one place.</p>
                        </div>
                        <span className="rd-open-label"><span /> Restaurant Open</span>
                    </div>
                    {renderContent()}
                </section>
            </main>
        </div>
    );
}

export default RestaurantDashboard;