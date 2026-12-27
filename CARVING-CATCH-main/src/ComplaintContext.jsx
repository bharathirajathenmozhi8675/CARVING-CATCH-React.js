import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { API_BASE } from "./config";

const ComplaintContext = createContext(null);
const API = `${API_BASE}/api/complaints`;

const authHeaders = () => {
    const token = localStorage.getItem("cc_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
};

export function ComplaintProvider({ children }) {
    const [items, setItems] = useState([]);

    const reload = useCallback(async () => {
        if (!localStorage.getItem("cc_token")) return;
        try {
            const res = await fetch(API, { headers: authHeaders() });
            if (res.ok) setItems(await res.json());
        } catch (err) {
            console.error("Complaints load failed:", err);
        }
    }, []);

    useEffect(() => {
        reload();
        const t = setInterval(reload, 10000);
        return () => clearInterval(t);
    }, [reload]);

    const submit = async (data) => {
        const res = await fetch(API, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders() },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error("Submit failed: " + res.status);
        await reload();
    };

    const setStatus = async (id, status) => {
        const res = await fetch(`${API}/${id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", ...authHeaders() },
            body: JSON.stringify({ status })
        });
        if (!res.ok) throw new Error("Update failed");
        const updated = await res.json();
        setItems(prev => prev.map(c => (c.id === id ? updated : c)));
    };

    return (
        <ComplaintContext.Provider value={{ items, submit, setStatus, reload }}>
            {children}
        </ComplaintContext.Provider>
    );
}

export const useComplaints = () => useContext(ComplaintContext);