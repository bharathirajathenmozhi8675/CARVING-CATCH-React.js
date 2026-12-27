import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { API_BASE } from "./config";

const OrderContext = createContext(null);
const API = `${API_BASE}/api/orders`;

const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("cc_token")}`
});

// Backend "amount" → frontend "total" (used by Order.jsx)
const normalize = o => ({ ...o, total: o.amount });

export function OrderProvider({ children }) {
    const [orders, setOrders] = useState([]);

    const loadOrders = useCallback(async () => {
        if (!localStorage.getItem("cc_token")) return;
        try {
            const res = await fetch(API, { headers: authHeaders() });
            if (!res.ok) return;
            const data = await res.json();
            setOrders(data.map(normalize));
        } catch (err) {
            console.error("Could not load orders:", err);
        }
    }, []);

    // First load + refresh every 5 seconds
    useEffect(() => {
        loadOrders();
        const timer = setInterval(loadOrders, 5000);
        return () => clearInterval(timer);
    }, [loadOrders]);

    const placeOrder = async ({ cartItems, total, payment, delivery, couponCode }) => {
        const body = {
            customer: delivery.name,
            phone: delivery.phone,
            address: `${delivery.address} - ${delivery.pincode}`,
            items: cartItems.map(i => ({
                foodId: i.id,
                name: i.name,
                price: i.price,
                quantity: i.quantity
            })),
            food: cartItems.map(i => `${i.name} x${i.quantity}`).join(", "),
            amount: total,
            couponCode,
            payment,
            paymentStatus: payment === "Cash on Delivery" ? "Pending" : "Paid",
            earning: 40
        };

        try {
            const res = await fetch(API, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error("Order failed");
            const saved = await res.json();
            setOrders(previous => [normalize(saved), ...previous]);
            return saved;
        } catch (err) {
            alert("Could not place the order. Please try again.");
            console.error(err);
            return null;
        }
    };

    const acceptOrder = async (id) => {
        try {
            const res = await fetch(`${API}/${id}/accept`, {
                method: "PATCH",
                headers: authHeaders()
            });
            if (res.status === 409) {
                alert("Another delivery partner already accepted this order.");
                loadOrders();
                return;
            }
            if (!res.ok) throw new Error();
            const updated = await res.json();
            setOrders(prev => prev.map(o => (o.id === id ? normalize(updated) : o)));
        } catch {
            alert("Could not accept the order.");
        }
    };

    const updateOrderStatus = async (id, status) => {
        try {
            const res = await fetch(`${API}/${id}/status`, {
                method: "PATCH",
                headers: authHeaders(),
                body: JSON.stringify({ status })
            });
            if (!res.ok) throw new Error("Update failed");
            const updated = await res.json();
            setOrders(previous => previous.map(o => (o.id === id ? normalize(updated) : o)));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <OrderContext.Provider value={{ orders, placeOrder, updateOrderStatus, acceptOrder, reload: loadOrders }}>
            {children}
        </OrderContext.Provider>
    );
}

export const useOrders = () => useContext(OrderContext);