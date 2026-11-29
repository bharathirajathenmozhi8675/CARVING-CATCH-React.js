import React from "react";
import "./Wishlist.css";
import { ArrowLeft, Heart, ShoppingCart, Trash2 } from "lucide-react";

function Wishlist({ items = [], onRemove, onBack, onAddToCart }) {
    return (
        <div className="wishlist-page">

            <div className="wishlist-header">
                <button onClick={onBack}>
                    <ArrowLeft size={22} />
                </button>

                <div>
                    <h2>My Wishlist</h2>
                    <p>Your favourite foods</p>
                </div>

                <Heart size={25} color="#E87545" />
            </div>

            <div className="wishlist-count">
                <h3>Saved Items</h3>
                <span>{items.length} Items</span>
            </div>

            {items.length > 0 ? (
                <div className="wishlist-list">
                    {items.map((item) => (
                        <div className="wishlist-card" key={item.id}>
                            <img src={item.image} alt={item.name} />

                            <div className="wishlist-details">
                                <h3>{item.name}</h3>
                                <p>{item.description}</p>
                                <strong>₹{item.price}</strong>

                                <button className="wishlist-cart-btn" onClick={() => onAddToCart?.(item)}>
                                    <ShoppingCart size={16} />
                                    Add to Cart
                                </button>
                            </div>

                            <button
                                className="wishlist-remove-btn"
                                onClick={() => onRemove?.(item.id)}
                                title="Remove"
                            >
                                <Trash2 size={19} />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="wishlist-empty">
                    <Heart size={55} />
                    <h3>Your Wishlist is Empty</h3>
                    <p>Add your favourite food items here.</p>
                    <button onClick={onBack}>Explore Foods</button>
                </div>
            )}
        </div>
    );
}

export default Wishlist;