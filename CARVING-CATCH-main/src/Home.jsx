import React, { useState, useEffect, useRef } from "react";
import "./Home.css";
import Orders from "./Order.jsx";
import Profile from "./Profile.jsx";
import Wishlist from "./Wishlist.jsx";
import Stars from "./Stars.jsx";
import Cart from "./Cart.jsx";
import Checkout from "./Checkout.jsx";
import { useOrders } from "./OrderContext.jsx";
import { useFoods } from "./FoodContext.jsx";

import {
    MapPin,
    ShoppingBag,
    Home as HomeIcon,
    Heart,
    User,
    Search,
    ChevronLeft,
    ChevronRight,
    ArrowLeft,
    Sun,
    Moon,
    Bell,
    CheckCircle2,
    X
} from "lucide-react";

function Home({ onLogout, userData }) {

    const [category, setCategory] = useState("All");
    const [search, setSearch] = useState("");
    const [restaurantName, setRestaurantName] = useState("All");
    const [cartItems, setCartItems] = useState([]);
    const [activeTab, setActiveTab] = useState("Home");
    const [navOpen, setNavOpen] = useState(true);

    // Shared data from Context (backend)
    const { orders, placeOrder } = useOrders();
    const { foods } = useFoods();

    const categories = [
        { name: "Chicken", icon: "🍗" },
        { name: "Noodles", icon: "🍜" },
        { name: "All", icon: "🍔" },
        { name: "Pizza", icon: "🍕" },
        { name: "Healthy", icon: "🥗" }
    ];

    // ---- Theme (light / dark), remembered in this browser ----
    const [theme, setTheme] = useState(() => {
        try {
            const saved = localStorage.getItem("cc_theme");
            if (saved === "light" || saved === "dark") return saved;
        } catch { /* ignore */ }
        return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    });
    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        try { localStorage.setItem("cc_theme", next); } catch { /* ignore */ }
    };

    // ---- Advertisement carousel ----
    const [adIndex, setAdIndex] = useState(0);
    const [adPaused, setAdPaused] = useState(false);

    // ---- Toast alerts (add to cart, order confirmed, status changes) ----
    const [toasts, setToasts] = useState([]);
    const toastId = useRef(0);
    const notify = (text, type = "info") => {
        const id = ++toastId.current;
        setToasts((previous) => [...previous.slice(-2), { id, text, type }]);
        setTimeout(() => setToasts((previous) => previous.filter((t) => t.id !== id)), 4500);
    };

    // Alert when one of my orders changes status (first load stays silent)
    const lastStatus = useRef(null);
    useEffect(() => {
        const current = Object.fromEntries(orders.map((o) => [o.id, o.status]));
        if (lastStatus.current) {
            orders.forEach((o) => {
                const before = lastStatus.current[o.id];
                if (before && before !== o.status) {
                    notify(`Order #${o.id} is now ${o.status}`, o.status === "Cancelled" ? "error" : "success");
                }
            });
        }
        lastStatus.current = current;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orders]);

    // Add food to cart
    const addToCart = (food) => {
        if (cartItems.length > 0 && cartItems[0].ownerEmail !== food.ownerEmail) {
            if (!window.confirm("Your cart has food from another restaurant. Clear the cart and add this item?")) return false;
            setCartItems([{ ...food, quantity: 1 }]);
            notify(`${food.name} added to cart`, "success");
            return true;
        }

        setCartItems((previousItems) => {
            const existingItem = previousItems.find((item) => item.id === food.id);
            if (existingItem) {
                return previousItems.map((item) =>
                    item.id === food.id ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...previousItems, { ...food, quantity: 1 }];
        });
        notify(`${food.name} added to cart`, "success");
        return true;
    };

    const increaseQuantity = (id) => {
        setCartItems((previousItems) =>
            previousItems.map((item) =>
                item.id === id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            )
        );
    };

    const decreaseQuantity = (id) => {
        setCartItems((previousItems) =>
            previousItems
                .map((item) =>
                    item.id === id
                        ? { ...item, quantity: item.quantity - 1 }
                        : item
                )
                .filter((item) => item.quantity > 0)
        );
    };

    const removeFromCart = (id) => {
        setCartItems((previousItems) =>
            previousItems.filter((item) => item.id !== id)
        );
    };

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const filteredFoods = foods.filter((food) => {
        const matchesCategory =
            category === "All" || food.category === category;

        const matchesSearch =
            food.name.toLowerCase().includes(search.toLowerCase());

        const matchesRestaurant =
            restaurantName === "All" || food.restaurant === restaurantName;

        return matchesCategory && matchesSearch && matchesRestaurant;
    });

    const [selectedFood, setSelectedFood] = useState(null);
    const [shop, setShop] = useState(null);

    // Customer address (user-ku thani thani-a, indha browser-la)
    const addressKey = `cc_address_${userData?.email || "guest"}`;
    const [address, setAddress] = useState(() => {
        try { return JSON.parse(localStorage.getItem(addressKey)); }
        catch { return null; }
    });
    const saveAddress = (value) => {
        setAddress(value);
        try { localStorage.setItem(addressKey, JSON.stringify(value)); }
        catch { /* ignore */ }
    };

    // Food open pannum bodhu restaurant details load
    useEffect(() => {
        setShop(null);
        if (!selectedFood?.ownerEmail) return;
        let cancelled = false;

        fetch(`https://java-production-56027c51.up.railway.app/api/restaurants/by-owner?email=${encodeURIComponent(selectedFood.ownerEmail)}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("cc_token")}` }
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => { if (!cancelled) setShop(data); })
            .catch(() => {});

        return () => { cancelled = true; };
    }, [selectedFood]);

    // Wishlist (saved per user in this browser)
    const wishlistKey = `cc_wishlist_${userData?.email || "guest"}`;
    const [wishlistIds, setWishlistIds] = useState(() => {
        try { return JSON.parse(localStorage.getItem(wishlistKey)) || []; }
        catch { return []; }
    });
    const toggleWishlist = (id) => {
        const next = wishlistIds.includes(id)
            ? wishlistIds.filter((item) => item !== id)
            : [...wishlistIds, id];
        setWishlistIds(next);
        try { localStorage.setItem(wishlistKey, JSON.stringify(next)); }
        catch { /* ignore */ }
    };

    // Reviews for each restaurant
    const [reviews, setReviews] = useState({});
    const ownerList = [...new Set(foods.map((food) => food.ownerEmail).filter(Boolean))].join(",");

    useEffect(() => {
        if (!ownerList) return;
        let cancelled = false;

        Promise.all(ownerList.split(",").map((email) =>
            fetch(`https://java-production-56027c51.up.railway.app/api/reviews/restaurant?email=${encodeURIComponent(email)}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem("cc_token")}` }
            })
                .then((res) => (res.ok ? res.json() : []))
                .catch(() => [])
                .then((list) => [email, list])
        )).then((entries) => {
            if (!cancelled) setReviews(Object.fromEntries(entries));
        });

        return () => { cancelled = true; };
    }, [ownerList]);

    const goTo = (tab) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0 });
    };

    const scrollToMenu = () =>
        document.getElementById("cc-menu")?.scrollIntoView({ behavior: "smooth" });

    const tabs = [
        { name: "Home", icon: HomeIcon },
        { name: "Orders", icon: ShoppingBag },
        { name: "Wishlist", icon: Heart },
        { name: "Profile", icon: User }
    ];

    // ---- Dashboard data (all derived from real foods / orders) ----
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const firstName = (userData?.name || "Guest").trim().split(" ")[0];

    // Ads: one per restaurant (its newest dish), max 3, plus a CARVING-CATCH brand ad (always shown)
    const foodAds = [...new Set(foods.map((food) => food.restaurant || food.ownerEmail).filter(Boolean))]
        .map((key) => [...foods].reverse().find((food) => (food.restaurant || food.ownerEmail) === key))
        .filter(Boolean)
        .slice(0, 3)
        .map((food) => ({
            id: `food-${food.id}`,
            tag: "Ad · Featured restaurant",
            title: food.restaurant || "Featured restaurant",
            text: `Try our ${food.name} · ₹${food.price}`,
            image: food.image,
            button: "Order now",
            onClick: () => setSelectedFood(food)
        }));
    const ads = [
        ...foodAds,
        {
            id: "brand",
            tag: "CARVING-CATCH",
            title: "Hungry? Order & eat.",
            text: "Fresh food from nearby restaurants, delivered to your door.",
            image: null,
            button: "Browse all food",
            onClick: () => openCategory("All")
        }
    ];
    const adCount = ads.length;
    const adThemes = ["magenta", "orange", "teal", "purple"];

    useEffect(() => {
        if (adCount < 2 || adPaused) return;
        const timer = setInterval(() => setAdIndex((i) => (i + 1) % adCount), 5000);
        return () => clearInterval(timer);
    }, [adCount, adPaused]);
    const latestFoods = foods.slice(-6).reverse();

    const categoryImage = (name) =>
        (name === "All" ? foods : foods.filter((food) => food.category === name)).find((food) => food.image)?.image;
    const categoryCount = (name) =>
        name === "All" ? foods.length : foods.filter((food) => food.category === name).length;

    const openCategory = (name) => {
        setCategory(name);
        setSearch("");
        setRestaurantName("All");
        goTo("Category");
    };

    const sortedOrders = [...orders].sort((a, b) => Number(b.id) - Number(a.id));
    const activeOrder = sortedOrders.find((o) => o.status !== "Delivered" && o.status !== "Cancelled");

    const stepOf = (status) => {
        if (status === "Delivered") return 3;
        if (status === "Ready" || status === "Picked Up" || status === "On The Way") return 2;
        if (status === "Preparing") return 1;
        return 0;
    };
    const headlineOf = (status) => ({
        New: "Order confirmed",
        Preparing: "Preparing your food",
        Ready: "Ready for pickup",
        "Picked Up": "Picked up",
        "On The Way": "On the way to you"
    }[status] || status);
    const steps = ["Confirmed", "Preparing", "On the way", "Delivered"];

    // Rewards: 1 point per Rs.10 on delivered orders
    const points = Math.floor(
        orders.filter((o) => o.status === "Delivered").reduce((sum, o) => sum + (Number(o.total) || 0), 0) / 10
    );
    const tiers = [
        { name: "Silver", from: 0 },
        { name: "Gold", from: 500 },
        { name: "Platinum", from: 1500 }
    ];
    const tierIndex = tiers.reduce((acc, tier, i) => (points >= tier.from ? i : acc), 0);
    const nextTier = tiers[tierIndex + 1];
    const tierProgress = nextTier
        ? Math.min(100, ((points - tiers[tierIndex].from) / (nextTier.from - tiers[tierIndex].from)) * 100)
        : 100;

    // Recent orders table
    const [orderFilter, setOrderFilter] = useState("All");
    const recentOrders = sortedOrders
        .filter((o) => orderFilter === "All" || o.status === orderFilter)
        .slice(0, 5);

    const reorder = (order) => {
        const picked = (order.items || [])
            .map((item) => {
                const food = foods.find((f) => String(f.id) === String(item.foodId ?? item.id));
                return food ? { ...food, quantity: item.quantity || 1 } : null;
            })
            .filter(Boolean);

        if (picked.length === 0) {
            notify("These items are not available right now", "error");
            return;
        }
        if (cartItems.length > 0 && !window.confirm("Replace the items in your cart with this order?")) return;
        setCartItems(picked);
        notify("Items from your old order are in the cart", "success");
        goTo("Cart");
    };

    const statusClass = (status) => `dz-status ${String(status || "").toLowerCase().replace(/\s+/g, "-")}`;

    const renderRating = (food) => {
        const list = reviews[food.ownerEmail] || [];
        if (list.length === 0) return <span className="cc-rating">No reviews yet</span>;
        const average = list.reduce((sum, review) => sum + review.rating, 0) / list.length;
        return (
            <span className="cc-rating">
                <Stars value={Math.round(average)} size={13} /> {average.toFixed(1)} ({list.length})
            </span>
        );
    };

    const renderHeart = (food) => (
        <button
            className="cc-heart"
            aria-label="Wishlist"
            aria-pressed={wishlistIds.includes(food.id)}
            onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(food.id);
            }}
        >
            <Heart size={18} color="#e0245e" fill={wishlistIds.includes(food.id) ? "#e0245e" : "none"} />
        </button>
    );

    const renderCard = (food) => (
        <article className="dz-card" key={food.id} onClick={() => setSelectedFood(food)}>
            <div className="dz-card-img">
                <img src={food.image} alt={food.name} loading="lazy" />
                {renderHeart(food)}
            </div>
            <div className="dz-card-body">
                <h3>{food.name}</h3>
                <small>{food.restaurant}</small>
                {renderRating(food)}
                <div className="dz-card-foot">
                    <strong>₹{food.price}</strong>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            addToCart(food);
                        }}
                        aria-label={`Add ${food.name}`}
                    >
                        Add
                    </button>
                </div>
            </div>
        </article>
    );

    // Full screen category page
    const categoryFoods = foods.filter((food) => {
        const matchesCategory = category === "All" || food.category === category;
        const matchesSearch = food.name.toLowerCase().includes(search.toLowerCase());
        const matchesRestaurant = restaurantName === "All" || food.restaurant === restaurantName;
        return matchesCategory && matchesSearch && matchesRestaurant;
    });
    const restaurantNames = [...new Set(foods.map((food) => food.restaurant).filter(Boolean))];

    const cartPill = (
        <button className="dz-cart" onClick={() => goTo("Cart")} aria-label="Cart">
            Cart <span>{cartCount}</span>
        </button>
    );

    return (
        <div className="home-container" data-theme={theme}>
            <div className="home-screen">

                {/* Alerts */}
                <div className="dz-toasts" role="status" aria-live="polite">
                    {toasts.map((t) => (
                        <div className={`dz-toast ${t.type}`} key={t.id}>
                            {t.type === "error" ? <X size={18} /> : t.type === "success" ? <CheckCircle2 size={18} /> : <Bell size={18} />}
                            <span>{t.text}</span>
                        </div>
                    ))}
                </div>

                {/* Top Header */}
                <header className="cc-header">
                    <button className="cc-brand" onClick={() => goTo("Home")}>
                        🍔 CARVING-CATCH
                    </button>

                    <nav className="cc-links">
                        {tabs.map((tab) => (
                            <button
                                key={tab.name}
                                className={activeTab === tab.name ? "active" : ""}
                                onClick={() => goTo(tab.name)}
                            >
                                {tab.name}
                            </button>
                        ))}
                    </nav>

                    <div className="cc-actions">
                        <span className="cc-user">Hi, {userData?.name || "Guest"}</span>
                        <button
                            className="dz-theme"
                            onClick={toggleTheme}
                            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                            title={theme === "dark" ? "Light mode" : "Dark mode"}
                        >
                            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        {cartPill}
                    </div>
                </header>

                {/* Page Content */}
                {activeTab === "Orders" ? (
                    <Orders
                        orders={orders}
                        onBack={() => setActiveTab("Home")}
                    />

                ) : activeTab === "Profile" ? (

                    <Profile
                        userData={userData}
                        address={address}
                        onSaveAddress={saveAddress}
                        onNavigate={goTo}
                        onBack={() => setActiveTab("Home")}
                        onLogout={onLogout}
                    />

                ) : activeTab === "Wishlist" ? (

                    <Wishlist
                        items={foods.filter((food) => wishlistIds.includes(food.id))}
                        onRemove={toggleWishlist}
                        onBack={() => setActiveTab("Home")}
                        onAddToCart={addToCart}
                    />

                ) : activeTab === "Checkout" ? (

                    <Checkout
                        cartItems={cartItems}
                        onBack={() => setActiveTab("Cart")}
                        onPlaceOrder={async (payload) => {
                            const saved = await placeOrder(payload);
                            if (saved) {
                                setCartItems([]);
                                notify(`Order #${saved.id} confirmed!`, "success");
                            }
                            return saved;
                        }}
                        userData={userData}
                        address={address}
                        onBackHome={() => setActiveTab("Home")}
                        onTrack={() => goTo("Orders")}
                    />

                ) : activeTab === "Cart" ? (

                    <Cart
                        cartItems={cartItems}
                        onIncrease={increaseQuantity}
                        onDecrease={decreaseQuantity}
                        onRemove={removeFromCart}
                        onBack={() => setActiveTab("Home")}
                        onCheckout={() => setActiveTab("Checkout")}
                    />

                ) : activeTab === "Category" ? (

                    <section className="dz-catscreen">
                        <div className="dz-cat-top">
                            <button className="dz-round" onClick={() => goTo("Home")} aria-label="Back">
                                <ArrowLeft size={20} />
                            </button>
                            <div className="dz-cat-title">
                                <h1>{category === "All" ? "All food" : category}</h1>
                                <p>{categoryFoods.length} {categoryFoods.length === 1 ? "item" : "items"}</p>
                            </div>
                            {cartPill}
                        </div>

                        <div className="dz-chips" role="tablist">
                            {categories.map((item) => (
                                <button
                                    key={item.name}
                                    role="tab"
                                    aria-selected={category === item.name}
                                    className={category === item.name ? "active" : ""}
                                    onClick={() => setCategory(item.name)}
                                >
                                    <span>{item.icon}</span> {item.name}
                                    <em>{categoryCount(item.name)}</em>
                                </button>
                            ))}
                        </div>

                        <div className="dz-filters">
                            <label className="dz-search">
                                <Search size={18} />
                                <input
                                    type="text"
                                    placeholder={`Search in ${category === "All" ? "all food" : category}...`}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </label>
                            <select
                                aria-label="Restaurant"
                                value={restaurantName}
                                onChange={(e) => setRestaurantName(e.target.value)}
                            >
                                <option value="All">All restaurants</option>
                                {restaurantNames.map((name) => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="dz-cards">{categoryFoods.map(renderCard)}</div>
                        {categoryFoods.length === 0 && <p className="dz-empty">No food found.</p>}
                    </section>

                ) : (
                    <main className="dz-main">
                        {/* Greeting */}
                        <div className="dz-greet">
                            <div>
                                <h1>{greeting}, {firstName}</h1>
                                <span className="dz-underline" />
                                <p>
                                    <MapPin size={13} /> {address?.text || "Add your address in Profile"} · What are you craving today?
                                </p>
                            </div>
                            <label className="dz-search">
                                <Search size={18} />
                                <input
                                    type="text"
                                    placeholder="Search for food..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </label>
                        </div>

                        {search ? (
                            <section className="dz-panel">
                                <h2>Results for “{search}”</h2>
                                <div className="dz-cards">{filteredFoods.map(renderCard)}</div>
                                {filteredFoods.length === 0 && <p className="dz-empty">No food found.</p>}
                            </section>
                        ) : (
                            <>
                                {/* Advertisement banners */}
                                <section
                                    className="dz-ads"
                                    aria-label="Advertisements"
                                    onMouseEnter={() => setAdPaused(true)}
                                    onMouseLeave={() => setAdPaused(false)}
                                >
                                    {ads.map((ad, i) => (
                                        <div
                                            key={ad.id}
                                            className={`dz-ad ${adThemes[i % adThemes.length]} ${i === adIndex % adCount ? "active" : ""}`}
                                            aria-hidden={i !== adIndex % adCount}
                                        >
                                            <div className="dz-ad-text">
                                                <span className="dz-eyebrow">{ad.tag}</span>
                                                <h2>{ad.title}</h2>
                                                <p>{ad.text}</p>
                                                <button className="dz-white-btn" onClick={ad.onClick}>{ad.button}</button>
                                            </div>
                                            {ad.image && <img src={ad.image} alt="" />}
                                        </div>
                                    ))}
                                    {adCount > 1 && (
                                        <div className="dz-dots">
                                            {ads.map((ad, i) => (
                                                <button
                                                    key={ad.id}
                                                    className={i === adIndex % adCount ? "active" : ""}
                                                    onClick={() => setAdIndex(i)}
                                                    aria-label={`Show ad ${i + 1}`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </section>

                                <div className="dz-layout">
                                    <div className="dz-col">
                                        {/* Live order tracker */}
                                        {activeOrder ? (
                                            <section className="dz-track">
                                                <span className="dz-eyebrow">
                                                    Order #{activeOrder.id}{activeOrder.restaurant ? ` · ${activeOrder.restaurant}` : ""}
                                                </span>
                                                <div className="dz-track-row">
                                                    <h2>{headlineOf(activeOrder.status)}</h2>
                                                    <ul>
                                                        {(activeOrder.items?.length
                                                            ? activeOrder.items.slice(0, 3).map((i) => `${i.quantity}× ${i.name}`)
                                                            : [activeOrder.food || activeOrder.name || ""]
                                                        ).map((line, i) => <li key={i}>{line}</li>)}
                                                    </ul>
                                                </div>
                                                <div className="dz-steps">
                                                    {steps.map((label, i) => (
                                                        <div key={label} className={i <= stepOf(activeOrder.status) ? "done" : ""}>
                                                            <i />
                                                            <span>{label}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                                {activeOrder.deliveryEmail && (
                                                    <div className="dz-partner">
                                                        <b>🛵</b>
                                                        <div>
                                                            <strong>Delivery partner assigned</strong>
                                                            <small>{activeOrder.deliveryName || "Your order is being delivered"}</small>
                                                        </div>
                                                    </div>
                                                )}
                                            </section>
                                        ) : (
                                            <section className="dz-track idle">
                                                <span className="dz-eyebrow">No active order</span>
                                                <h2>Hungry already?</h2>
                                                <p>Your live order tracking will show up here.</p>
                                                <button className="dz-white-btn" onClick={() => openCategory("All")}>
                                                    Browse food
                                                </button>
                                            </section>
                                        )}

                                        {/* Categories + Fresh picks */}
                                        <section className="dz-panel">
                                            <div className="dz-panel-head">
                                                <h2>Categories</h2>
                                                <button className="dz-link" onClick={() => openCategory("All")}>See all</button>
                                            </div>
                                            <div className="dz-cats">
                                                {categories.map((item) => {
                                                    const image = categoryImage(item.name);
                                                    return (
                                                        <button key={item.name} onClick={() => openCategory(item.name)}>
                                                            <span className="dz-cat-circle">
                                                                {image ? <img src={image} alt="" /> : item.icon}
                                                            </span>
                                                            <strong>{item.name}</strong>
                                                            <small>{categoryCount(item.name)} items</small>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="dz-panel-head" id="cc-menu">
                                                <h2>Fresh picks</h2>
                                            </div>
                                            <div className="dz-cards">{latestFoods.map(renderCard)}</div>
                                            {foods.length === 0 && <p className="dz-empty">No food yet.</p>}
                                        </section>

                                        {/* Recent orders */}
                                        <section className="dz-panel">
                                            <div className="dz-panel-head">
                                                <h2>Recent orders</h2>
                                                <div className="dz-pills">
                                                    {["All", "Delivered", "Cancelled"].map((f) => (
                                                        <button
                                                            key={f}
                                                            className={orderFilter === f ? "active" : ""}
                                                            onClick={() => setOrderFilter(f)}
                                                        >
                                                            {f}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {recentOrders.length === 0 ? (
                                                <p className="dz-empty">No orders yet.</p>
                                            ) : (
                                                <div className="dz-orders">
                                                    {recentOrders.map((order) => (
                                                        <div className="dz-order" key={order.id}>
                                                            <div className="dz-order-main">
                                                                <strong>{order.restaurant || `Order #${order.id}`}</strong>
                                                                <small>
                                                                    {order.items?.length
                                                                        ? order.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")
                                                                        : order.food}
                                                                </small>
                                                            </div>
                                                            <span className="dz-order-date">{order.date}</span>
                                                            <span className="dz-order-total">₹{order.total}</span>
                                                            <span className={statusClass(order.status)}>{order.status}</span>
                                                            <button onClick={() => reorder(order)}>Reorder</button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </section>
                                    </div>

                                    <aside className="dz-col dz-side">
                                        <section className="dz-panel">
                                            <h2>Rewards</h2>
                                            <div className="dz-points">{points.toLocaleString("en-IN")}</div>
                                            <small>points · {tiers[tierIndex].name} member</small>
                                            <div className="dz-bar"><i style={{ width: `${tierProgress}%` }} /></div>
                                            <p>
                                                {nextTier
                                                    ? `${nextTier.from - points} points to ${nextTier.name}. `
                                                    : "You reached the top tier. "}
                                                Each delivered order earns 1 point per ₹10.
                                            </p>
                                        </section>

                                        <section className="dz-panel">
                                            <h2>Deliver to</h2>
                                            <button className="dz-address" onClick={() => goTo("Profile")}>
                                                <b>Home</b>
                                                <span>{address?.text || "Add your delivery address"}</span>
                                                <em>{address?.text ? "Change in Profile" : "Open Profile"}</em>
                                            </button>
                                        </section>

                                        <section className="dz-promo">
                                            <h2>Got a coupon?</h2>
                                            <p>Apply your code at checkout and save on your order.</p>
                                            <button className="dz-white-btn" onClick={() => goTo("Cart")}>Go to cart</button>
                                        </section>
                                    </aside>
                                </div>
                            </>
                        )}

                        <footer className="cc-footer">CARVING-CATCH</footer>
                    </main>
                )}

                {/* Food Details */}
                {selectedFood && (
                    <div className="cc-overlay" onClick={() => setSelectedFood(null)}>
                        <div
                            className="cc-modal"
                            role="dialog"
                            aria-modal="true"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button className="cc-close" onClick={() => setSelectedFood(null)} aria-label="Close">
                                ✕
                            </button>

                            <img src={selectedFood.image} alt={selectedFood.name} />

                            <div className="cc-modal-body">
                                <h2>{selectedFood.name}</h2>
                                <strong>₹{selectedFood.price}</strong>

                                <div className="cc-modal-row">
                                    {renderRating(selectedFood)}
                                    {renderHeart(selectedFood)}
                                </div>

                                <h4>Description</h4>
                                <p>{selectedFood.description || "No description"}</p>

                                <h4>Restaurant Details</h4>
                                {[
                                    ["Restaurant", shop?.name || selectedFood.restaurant],
                                    ["Owner", shop?.owner],
                                    ["Email", shop?.email],
                                    ["Phone", shop?.phone],
                                    ["Address", shop?.address],
                                    ["Timing", shop?.hours]
                                ]
                                    .filter(([, value]) => value)
                                    .map(([label, value]) => (
                                        <p key={label}><b>{label}:</b> {value}</p>
                                    ))}

                                <h4>Restaurant Reviews</h4>
                                {(reviews[selectedFood.ownerEmail] || []).slice(0, 5).map((review) => (
                                    <div key={review.id}>
                                        <p>
                                            <b>{review.customerName || "Customer"}</b>{" "}
                                            <Stars value={review.rating} size={13} />
                                        </p>
                                        <p>{review.comment}</p>
                                    </div>
                                ))}
                                {!(reviews[selectedFood.ownerEmail] || []).length && <p>No reviews yet</p>}

                                <button
                                    className="cc-primary"
                                    onClick={() => {
                                        addToCart(selectedFood);
                                        setSelectedFood(null);
                                    }}
                                >
                                    Add to Cart
                                </button>
                                <button
                                    className="cc-primary"
                                    onClick={() => {
                                        const added = addToCart(selectedFood);
                                        setSelectedFood(null);
                                        if (added) goTo("Checkout");
                                    }}
                                >
                                    Order Now
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Bottom Navigation (mobile) */}
                <div className={`bottom-navigation ${navOpen ? "expanded" : "collapsed"}`}>
                    {navOpen && (
                        <>
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.name}
                                        className={activeTab === tab.name ? "selected" : ""}
                                        onClick={() => goTo(tab.name)}
                                    >
                                        <Icon size={24} />
                                        <span>{tab.name}</span>
                                    </button>
                                );
                            })}
                        </>
                    )}

                    <button
                        className="nav-toggle"
                        onClick={() => setNavOpen(!navOpen)}
                    >
                        {navOpen ? (
                            <ChevronRight size={25} />
                        ) : (
                            <ChevronLeft size={25} />
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}

export default Home;
