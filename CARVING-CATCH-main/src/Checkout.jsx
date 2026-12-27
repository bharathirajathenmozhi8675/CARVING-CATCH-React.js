import React, { useState } from "react";
import "./Checkout.css";
import {
    ArrowLeft,
    MapPin,
    CreditCard,
    CheckCircle
} from "lucide-react";
import { API_BASE } from "./config";

function Checkout({ cartItems = [], onBack, onPlaceOrder, onBackHome, onTrack, userData, address }) {

    const [step, setStep] = useState(1);
    const [orderPlaced, setOrderPlaced] = useState(false);

    const [delivery, setDelivery] = useState({
        name: userData?.name || "",
        phone: userData?.phone || "",
        address: address?.text || "",
        pincode: ""
    });

    const [payment, setPayment] = useState("Cash on Delivery");

    const subtotal = cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const deliveryFee = cartItems.length > 0 ? 30 : 0;
    const [code, setCode] = useState("");
    const [coupon, setCoupon] = useState(null);     // { code, discount }
    const [couponMessage, setCouponMessage] = useState("");
    const [placing, setPlacing] = useState(false);
    const [confirmed, setConfirmed] = useState(null); // { id, amount, count }

    const discount = coupon?.discount || 0;
    const total = subtotal + deliveryFee - discount;

    // Discount is checked by the server
    const applyCoupon = async () => {
        setCoupon(null);
        setCouponMessage("");
        if (!code.trim()) return;
        try {
            const res = await fetch(
                `${API_BASE}/api/orders/coupon?code=${encodeURIComponent(code.trim())}&subtotal=${subtotal}`,
                { headers: { Authorization: `Bearer ${localStorage.getItem("cc_token")}` } }
            );
            if (!res.ok) throw new Error();
            const data = await res.json();
            setCoupon(data);
            setCouponMessage(`Coupon applied: ₹${data.discount} off`);
        } catch {
            setCouponMessage("This coupon cannot be used for this order.");
        }
    };

    const handleChange = (e) => {
        setDelivery({
            ...delivery,
            [e.target.name]: e.target.value
        });
    };

    const handleNext = (e) => {
        e.preventDefault();

        if (
            !delivery.name.trim() ||
            !delivery.phone.trim() ||
            !delivery.address.trim() ||
            !delivery.pincode.trim()
        ) {
            alert("Please fill all delivery details");
            return;
        }

        if (!/^[0-9]{10}$/.test(delivery.phone)) {
            alert("Enter a valid 10 digit phone number");
            return;
        }

        if (!/^[0-9]{6}$/.test(delivery.pincode)) {
            alert("Enter a valid 6 digit pincode");
            return;
        }

        setStep(2);
    };

    const handlePlaceOrder = async () => {
        setPlacing(true);
        const saved = await onPlaceOrder?.({
            delivery,
            payment,
            cartItems,
            total,
            couponCode: coupon?.code || null
        });
        setPlacing(false);

        if (saved) {
            setConfirmed({
                id: saved.id,
                amount: saved.amount ?? total,
                count: cartItems.reduce((sum, item) => sum + item.quantity, 0)
            });
            setOrderPlaced(true);
        }
    };

    if (orderPlaced) {
        return (
            <div className="checkout-done">
                <div className="order-confirm-overlay" role="alertdialog" aria-modal="true" aria-labelledby="oc-title">
                    <div className="order-confirm">
                        <div className="oc-check"><CheckCircle size={46} color="#fff" /></div>

                        <h2 id="oc-title">Order confirmed!</h2>
                        <p>Thank you for ordering with CARVING-CATCH. The restaurant has received your order.</p>

                        <div className="oc-details">
                            <span>Order ID <strong>#{confirmed?.id}</strong></span>
                            <span>Items <strong>{confirmed?.count}</strong></span>
                            <span>Total paid <strong>₹{confirmed?.amount}</strong></span>
                        </div>

                        <p className="oc-note">You will get an alert here each time your order status changes.</p>

                        <button className="oc-primary" onClick={onTrack}>Track my order</button>
                        <button className="oc-secondary" onClick={onBackHome}>Back to Home</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page">

            <div className="checkout-header">

                <button
                    className="checkout-back"
                    onClick={() => {
                        if (step === 2) {
                            setStep(1);
                        } else {
                            onBack?.();
                        }
                    }}
                >
                    <ArrowLeft size={20} />
                </button>

                <h2>Checkout</h2>

            </div>

            <div className="checkout-steps">
                <div className={step === 1 ? "active-step" : "completed-step"}>
                    1. Delivery
                </div>

                <div className={step === 2 ? "active-step" : ""}>
                    2. Payment
                </div>
            </div>

            {step === 1 ? (

                <form className="checkout-form" onSubmit={handleNext}>

                    <h3>
                        <MapPin size={20} />
                        Delivery Details
                    </h3>

                    <label>Customer Name</label>

                    <input
                        type="text"
                        name="name"
                        placeholder="Enter your name"
                        value={delivery.name}
                        onChange={handleChange}
                        required
                    />

                    <label>Phone Number</label>

                    <input
                        type="tel"
                        name="phone"
                        placeholder="10 digit mobile number"
                        value={delivery.phone}
                        onChange={handleChange}
                        maxLength={10}
                        required
                    />

                    <label>Delivery Address</label>

                    <textarea
                        name="address"
                        placeholder="Enter your full address"
                        value={delivery.address}
                        onChange={handleChange}
                        required
                    />

                    <label>Pincode</label>

                    <input
                        type="text"
                        name="pincode"
                        placeholder="6 digit pincode"
                        value={delivery.pincode}
                        onChange={handleChange}
                        maxLength={6}
                        required
                    />

                    <button type="submit" className="checkout-next">
                        Next
                    </button>

                </form>

            ) : (

                <div className="checkout-form">

                    <h3>
                        <CreditCard size={20} />
                        Payment Details
                    </h3>

                    <div className="payment-options">

                        <label>
                            <input
                                type="radio"
                                value="Cash on Delivery"
                                checked={payment === "Cash on Delivery"}
                                onChange={(e) => setPayment(e.target.value)}
                            />
                            Cash on Delivery
                        </label>

                        <label>
                            <input
                                type="radio"
                                value="UPI"
                                checked={payment === "UPI"}
                                onChange={(e) => setPayment(e.target.value)}
                            />
                            UPI
                        </label>

                        <label>
                            <input
                                type="radio"
                                value="Card"
                                checked={payment === "Card"}
                                onChange={(e) => setPayment(e.target.value)}
                            />
                            Debit / Credit Card
                        </label>

                    </div>

                    <div style={{ display: "flex", gap: 8, margin: "14px 0 6px" }}>
                        <input
                            type="text"
                            placeholder="Coupon code"
                            value={code}
                            onChange={(e) => {
                                setCode(e.target.value.toUpperCase());
                                setCoupon(null);
                                setCouponMessage("");
                            }}
                            style={{ flex: 1, minWidth: 0 }}
                        />
                        <button type="button" onClick={applyCoupon}>Apply</button>
                    </div>
                    {couponMessage && <p role="status">{couponMessage}</p>}

                    <div className="checkout-summary">
                        <h3>Order Summary</h3>

                        <p>
                            Subtotal <strong>₹{subtotal}</strong>
                        </p>

                        <p>
                            Delivery Fee <strong>₹{deliveryFee}</strong>
                        </p>

                        {discount > 0 && (
                            <p>
                                Coupon Discount <strong>-₹{discount}</strong>
                            </p>
                        )}

                        <hr />

                        <h3>
                            Total <strong>₹{total}</strong>
                        </h3>
                    </div>

                    <button
                        className="checkout-next"
                        onClick={handlePlaceOrder}
                        disabled={cartItems.length === 0 || placing}
                    >
                        Place Order - ₹{total}
                    </button>

                </div>

            )}

        </div>
    );
}

export default Checkout;