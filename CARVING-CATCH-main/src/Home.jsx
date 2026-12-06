import React, { useState, useEffect } from "react";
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
    ChevronRight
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

    // Add food to cart
   const addToCart = (food) => {
    if (cartItems.length > 0 && cartItems[0].ownerEmail !== food.ownerEmail) {
        if (!window.confirm("Your cart has food from another restaurant. Clear the cart and add this item?")) return false;
        setCartItems([{ ...food, quantity: 1 }]);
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

    const heroImage = foods.find((food) => food.image)?.image;
    const latestFoods = foods.slice(-4).reverse();

    const renderCard = (food) => (
        <article className="cc-card" key={food.id} onClick={() => setSelectedFood(food)}>
            <img src={food.image} alt={food.name} />
            {renderHeart(food)}
            <div className="cc-card-body">
                <h3>{food.name}</h3>
                <small>{food.restaurant}</small>
                {renderRating(food)}
                <p>{food.description}</p>
                <div className="cc-price">
                    <strong>₹{food.price}</strong>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            addToCart(food);
                        }}
                        aria-label={`Add ${food.name}`}
                    >
                        +
                    </button>
                </div>
            </div>
        </article>
    );

    return (
        <div className="home-container">
            <div className="home-screen">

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
                        <button className="cc-cart" onClick={() => goTo("Cart")} aria-label="Cart">
                            <ShoppingBag size={20} />
                            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                        </button>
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
                        onPlaceOrder={placeOrder}
                        userData={userData}
                        address={address}
                        onBackHome={() => {
                            setCartItems([]);
                            setActiveTab("Home");
                        }}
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

                ) : (
                    <main>
                        {/* Hero */}
                        <section className="cc-hero">
                            <div>
                                <span className="cc-pill">
                                    <MapPin size={14} /> {address?.text || "Add your address in Profile"}
                                </span>
                                <h1>Hungry? <em>Order & Eat.</em></h1>
                                <p>Pick your favourite food from nearby restaurants.</p>

                                <label className="cc-search">
                                    <Search size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search for food..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </label>

                                <button className="cc-primary" onClick={scrollToMenu}>
                                    View Menu
                                </button>
                            </div>

                            {heroImage && <img src={heroImage} alt="" />}
                        </section>

                        {/* Categories */}
                        <section className="cc-section">
                            <h2>Categories</h2>
                            <div className="cc-categories">
                                {categories.map((item) => {
                                    const count = item.name === "All"
                                        ? foods.length
                                        : foods.filter((food) => food.category === item.name).length;

                                    return (
                                        <button
                                            key={item.name}
                                            className={category === item.name ? "active" : ""}
                                            onClick={() => {
                                                setCategory(item.name);
                                                scrollToMenu();
                                            }}
                                        >
                                            <span>{item.icon}</span>
                                            <strong>{item.name}</strong>
                                            <small>{count} items</small>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Latest */}
                        {!search && category === "All" && restaurantName === "All" && foods.length > 4 && (
                            <section className="cc-section">
                                <h2>Fresh Picks</h2>
                                <div className="cc-grid">{latestFoods.map(renderCard)}</div>
                            </section>
                        )}

                        {/* Menu */}
                        <section className="cc-section" id="cc-menu">
                            <h2>{category === "All" ? "Our Menu" : category}</h2>
                            <select
                                className="cc-select"
                                aria-label="Restaurant"
                                value={restaurantName}
                                onChange={(e) => setRestaurantName(e.target.value)}
                            >
                                <option value="All">All restaurants</option>
                                {[...new Set(foods.map((food) => food.restaurant).filter(Boolean))].map((name) => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                            <div className="cc-grid">{filteredFoods.map(renderCard)}</div>
                            {filteredFoods.length === 0 && (
                                <p className="cc-empty">No food found.</p>
                            )}
                        </section>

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
                            <button
                                className={activeTab === "Home" ? "selected" : ""}
                                onClick={() => setActiveTab("Home")}
                            >
                                <HomeIcon size={24} />
                                <span>Home</span>
                            </button>

                            <button
                                className={activeTab === "Orders" ? "selected" : ""}
                                onClick={() => setActiveTab("Orders")}
                            >
                                <ShoppingBag size={24} />
                                <span>Orders</span>
                            </button>

                            <button
                                className={activeTab === "Wishlist" ? "selected" : ""}
                                onClick={() => setActiveTab("Wishlist")}
                            >
                                <Heart size={24} />
                                <span>Wishlist</span>
                            </button>

                            <button
                                className={activeTab === "Profile" ? "selected" : ""}
                                onClick={() => setActiveTab("Profile")}
                            >
                                <User size={24} />
                                <span>Profile</span>
                            </button>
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