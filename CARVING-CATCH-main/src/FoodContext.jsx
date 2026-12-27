import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { API_BASE } from "./config";

const FoodContext = createContext(null);
const API = `${API_BASE}/api/foods`;

const authHeaders = () => {
    const token = localStorage.getItem("cc_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const normalize = f => ({ ...f, image: f.photo });

export function FoodProvider({ children }) {
    const [foods, setFoods] = useState([]);

    const reload = useCallback(async () => {
        try {
            const res = await fetch(API, { headers: authHeaders() });
            if (!res.ok) return;
            setFoods((await res.json()).map(normalize));
        } catch (err) {
            console.error("Foods load failed:", err);
        }
    }, []);

    useEffect(() => {
        reload();
        const t = setInterval(reload, 10000);
        return () => clearInterval(t);
    }, [reload]);

   const send = async (url, method, body) => {
    const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`${res.status} ${text.slice(0, 150)}`);
    }
    await reload();
};
    const addFood = food => send(API, "POST", food);
    const updateFood = (id, food) => send(`${API}/${id}`, "PUT", food);
    const deleteFood = id => send(`${API}/${id}`, "DELETE");

    return (
        <FoodContext.Provider value={{ foods, addFood, updateFood, deleteFood, reload }}>
            {children}
        </FoodContext.Provider>
    );
}

export const useFoods = () => useContext(FoodContext);