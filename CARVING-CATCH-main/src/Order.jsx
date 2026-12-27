import React, { useState } from "react";
import "./Orders.css";
import Stars from "./Stars.jsx";
import { useComplaints } from "./ComplaintContext.jsx";
import {
    ArrowLeft,
    Package,
    Clock,
    CheckCircle
} from "lucide-react";
import { API_BASE } from "./config";

function Orders({ onBack, orders = [] }) {

    const [activeFilter, setActiveFilter] = useState("All");

    const filters = ["All", "New", "Preparing", "Delivered"];

    const filteredOrders =
        activeFilter === "All"
            ? orders
            : orders.filter(
                (order) => order.status === activeFilter
            );

    const getStatusClass = (status) => {
        if (status === "Delivered") return "delivered";
        if (status === "Preparing") return "preparing";
        return "pending";
    };

    const getStatusIcon = (status) => {
        if (status === "Delivered") return <CheckCircle size={16} />;
        if (status === "Preparing") return <Clock size={16} />;
        return <Package size={16} />;
    };
    const { submit } = useComplaints();
const [reportFor, setReportFor] = useState(null);   // order id
const [reportType, setReportType] = useState("COMPLAINT");
const [reason, setReason] = useState("Late Delivery");
const [details, setDetails] = useState("");
const [txn, setTxn] = useState("");
const [proof, setProof] = useState("");

const pickProof = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
        alert("Image only, max 2 MB.");
        return;
    }
    const reader = new FileReader();
    reader.onload = () => setProof(reader.result);
    reader.readAsDataURL(file);
};

const sendReport = async (order) => {
    try {
        await submit({
            type: reportType,
            orderId: order.id,
            reason,
            description: details,
            transactionId: reportType === "PAYMENT" ? txn : null,
            proof: proof || null
        });
        alert("Submitted. Admin will review it.");
        setReportFor(null);
        setDetails(""); setTxn(""); setProof("");
    } catch {
        alert("Submit failed.");
    }
};
   
    const [rating, setRating] = useState({});     // { orderId: stars }
const [comment, setComment] = useState({});   // { orderId: text }
const [reviewed, setReviewed] = useState({}); // { orderId: true }

const submitReview = async (order) => {
    const stars = rating[order.id];
    if (!stars) { alert("Please select a star rating."); return; }

    const token = localStorage.getItem("cc_token");
    try {
        const res = await fetch(`${API_BASE}/api/reviews`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                orderId: order.id,
                customerName: order.customer,
                restaurant: order.restaurant,
                restaurantEmail: order.restaurantEmail,
                rating: stars,
                comment: comment[order.id] || ""
            })
        });
        if (res.status === 409) {
            setReviewed(p => ({ ...p, [order.id]: true }));
            return;
        }
        if (!res.ok) throw new Error();
        setReviewed(p => ({ ...p, [order.id]: true }));
    } catch {
        alert("Could not submit the review.");
    }
};
    return (
        <div className="orders-page">

            <div className="orders-header">
                <button onClick={onBack}>
                    <ArrowLeft />
                </button>

                <h2>My Orders</h2>
                <Package />
            </div>

            <div className="orders-title">
                <h1>Your Orders</h1>
                <p>Track and manage your food orders</p>
            </div>

            {/* Order Filters */}

            <div className="orders-tabs">
                {filters.map((filter) => (
                    <button
                        key={filter}
                        className={
                            activeFilter === filter ? "active" : ""
                        }
                        onClick={() => setActiveFilter(filter)}
                    >
                        {filter}
                    </button>
                ))}
            </div>

            {/* Order List */}

            {filteredOrders.length === 0 ? (

                <div className="empty-orders">
                    <Package size={55} />
                    <h2>No Orders Found</h2>
                    <p>Your orders will appear here.</p>

                    <button onClick={onBack}>
                        Order Food
                    </button>
                </div>

            ) : (

                filteredOrders.map((order) => (

                    <div className="order-card" key={order.id}>
                          {order.status === "Delivered" && (
    reviewed[order.id] ? (
        <p style={{ color: "#219653", fontSize: 12, marginTop: 10 }}>
            Thanks for your review!
        </p>
    ) : (
        <div style={{ marginTop: 12 }}>
            <Stars
                value={rating[order.id] || 0}
                size={22}
                onChange={n => setRating(p => ({ ...p, [order.id]: n }))}
            />
            <input
                placeholder="Write a comment (optional)"
                value={comment[order.id] || ""}
                onChange={e => setComment(p => ({ ...p, [order.id]: e.target.value }))}
                style={{ display: "block", width: "100%", margin: "8px 0", padding: 8 }}
            />
            <button onClick={() => submitReview(order)}>Submit Review</button>
        </div>
    )
)}
                        <div className="order-top">

                            <div>
                                <small>Order ID</small>
                                <h3>{order.id}</h3>
                            </div>

                            <span className={getStatusClass(order.status)}>
                                {getStatusIcon(order.status)}
                                {order.status}
                            </span>

                        </div>

                        <div className="order-food">

                            <div className="order-food-icon">
                                <Package size={30} />
                            </div>

                            <div>
                                <h3>
                                    {order.items?.map((item) => item.name).join(", ")}
                                    {!order.items && order.name}
                                </h3>

                                <p>{order.date}</p>

                                <p>
                                    Payment: {order.payment || "Not specified"}
                                </p>
                            </div>

                        </div>

                        <div className="order-bottom">

                            <strong>₹{order.total}</strong>

                            <span>
                                {order.items?.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0
                                ) || 1} Items
                            </span>


                        </div>
                        <button
    type="button"
    style={{ marginTop: 10, background: "none", border: 0, color: "#d94444", cursor: "pointer" }}
    onClick={() => setReportFor(reportFor === order.id ? null : order.id)}
>
    Report a problem
</button>

{reportFor === order.id && (
    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
        <select value={reportType} onChange={e => {
            setReportType(e.target.value);
            setReason(e.target.value === "PAYMENT" ? "Amount deducted but order failed" : "Late Delivery");
        }}>
            <option value="COMPLAINT">Order complaint</option>
            <option value="PAYMENT">Payment issue</option>
        </select>

        {reportType === "COMPLAINT" ? (
            <select value={reason} onChange={e => setReason(e.target.value)}>
                <option>Late Delivery</option>
                <option>Wrong Food Received</option>
                <option>Food Quality</option>
                <option>Missing Items</option>
                <option>Other</option>
            </select>
        ) : (
            <>
                <select value={reason} onChange={e => setReason(e.target.value)}>
                    <option>Amount deducted but order failed</option>
                    <option>Refund not received</option>
                    <option>Charged twice</option>
                    <option>Other</option>
                </select>
                <input
                    placeholder="Transaction ID"
                    value={txn}
                    onChange={e => setTxn(e.target.value)}
                />
            </>
        )}

        <textarea
            placeholder="Describe the problem"
            value={details}
            onChange={e => setDetails(e.target.value)}
        />
        <input type="file" accept="image/*" onChange={pickProof} />
        <button type="button" onClick={() => sendReport(order)}>Submit</button>
    </div>
)}

                    </div>

                ))

            )}

        </div>
    );
}

export default Orders;