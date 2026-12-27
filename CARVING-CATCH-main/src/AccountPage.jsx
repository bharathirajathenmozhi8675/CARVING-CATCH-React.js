import React, { useState } from "react";
import "./AccountPage.css";
import { API_BASE } from "./config";

// Add your real support details here
const SUPPORT_EMAIL = "";
const SUPPORT_PHONE = "";

const titles = {
    account: "My Account",
    address: "My Address",
    security: "Privacy & Security",
    help: "Help & Support"
};

const faqs = [
    ["Where can I see my order status?", "Open the My Orders page."],
    ["Can I order from two restaurants at once?", "No. Each order can have food from one restaurant only."],
    ["How do I change my address?", "Open My Address and save a new one."]
];

function AccountPage({ initialSection: section, userData, address, onSaveAddress, onBack }) {
    const stored = (() => {
        try { return JSON.parse(localStorage.getItem("cc_user")) || {}; }
        catch { return {}; }
    })();
    const user = {
        name: userData?.name || stored.name || "",
        email: userData?.email || stored.email || "",
        phone: userData?.phone || stored.phone || ""
    };

    const [draft, setDraft] = useState(address || { text: "", lat: null, lon: null });
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [passwords, setPasswords] = useState({ oldPassword: "", newPassword: "" });

    const useMyLocation = () => {
        if (!navigator.geolocation) {
            setMessage("Location is not supported in this browser.");
            return;
        }
        setBusy(true);
        setMessage("Getting your location...");
        navigator.geolocation.getCurrentPosition(
            async ({ coords }) => {
                const lat = coords.latitude;
                const lon = coords.longitude;
                setDraft((previous) => ({ ...previous, lat, lon }));
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
                    );
                    if (!res.ok) throw new Error();
                    const data = await res.json();
                    setDraft({ text: data.display_name || "", lat, lon });
                    setMessage("Check the address, add your door number and save.");
                } catch {
                    setMessage("Could not find the address. Please type it.");
                }
                setBusy(false);
            },
            () => {
                setBusy(false);
                setMessage("Allow location access or type your address.");
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const saveAddress = () => {
        if (!draft.text.trim()) {
            setMessage("Please enter your address.");
            return;
        }
        onSaveAddress(draft);
        setMessage("Address saved ✅");
    };

    const changePassword = async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        try {
            const res = await fetch(`${API_BASE}/api/account/password`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("cc_token")}`
                },
                body: JSON.stringify(passwords)
            });
            if (res.ok) {
                setPasswords({ oldPassword: "", newPassword: "" });
                setMessage("Password changed ✅");
            } else if (res.status === 400) {
                setMessage("Old password is wrong or the new password is under 6 characters.");
            } else {
                setMessage(`Password not changed (error ${res.status}).`);
            }
        } catch {
            setMessage("Could not connect to the server.");
        }
        setBusy(false);
    };

    const mapUrl = draft.lat != null &&
        `https://www.openstreetmap.org/export/embed.html?bbox=${draft.lon - 0.005},${draft.lat - 0.003},${draft.lon + 0.005},${draft.lat + 0.003}&layer=mapnik&marker=${draft.lat},${draft.lon}`;

    return (
        <div className="ac-page">
            <div className="ac-header">
                <button onClick={onBack} aria-label="Back">←</button>
                <h2>{titles[section]}</h2>
            </div>

            {section === "account" && (
                <div className="ac-card">
                    <p><b>Name:</b> {user.name || "-"}</p>
                    <p><b>Email:</b> {user.email || "-"}</p>
                    <p><b>Phone:</b> {user.phone || "-"}</p>
                </div>
            )}

            {section === "address" && (
                <div className="ac-card">
                    <button className="ac-button" onClick={useMyLocation} disabled={busy}>
                        📍 Use my current location
                    </button>
                    {mapUrl && <iframe title="Map" className="ac-map" src={mapUrl} />}
                    <textarea
                        rows="3"
                        placeholder="Door no, street, area, pincode"
                        value={draft.text}
                        onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                    />
                    <button className="ac-button" onClick={saveAddress}>Save Address</button>
                    <small>Map and address data © OpenStreetMap contributors</small>
                </div>
            )}

            {section === "security" && (
                <div className="ac-card">
                    <form onSubmit={changePassword}>
                        <input
                            type="password"
                            placeholder="Old password"
                            autoComplete="current-password"
                            required
                            value={passwords.oldPassword}
                            onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })}
                        />
                        <input
                            type="password"
                            placeholder="New password (min 6)"
                            autoComplete="new-password"
                            minLength={6}
                            required
                            value={passwords.newPassword}
                            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                        />
                        <button className="ac-button" type="submit" disabled={busy}>Change Password</button>
                    </form>
                    <p>Your saved address stays in this browser. Location is read only when you press the button.</p>
                </div>
            )}

            {section === "help" && (
                <div className="ac-card">
                    {faqs.map(([question, answer]) => (
                        <details key={question}>
                            <summary>{question}</summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                    {SUPPORT_EMAIL && <a href={`mailto:${SUPPORT_EMAIL}`}>✉️ {SUPPORT_EMAIL}</a>}
                    {SUPPORT_PHONE && <a href={`tel:${SUPPORT_PHONE}`}>📞 {SUPPORT_PHONE}</a>}
                </div>
            )}

            {message && <p className="ac-message" role="status">{message}</p>}
        </div>
    );
}

export default AccountPage;