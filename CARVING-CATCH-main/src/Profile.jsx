import React, { useRef, useState } from "react";
import "./Profile.css";
import AccountPage from "./AccountPage.jsx";
import {
    ArrowLeft, User, Mail, Phone, MapPin, Package, Heart,
    Settings, HelpCircle, LogOut, Edit, ChevronRight,
    ShieldCheck, Camera
} from "lucide-react";

function Profile({ onBack, onLogout, userData, address, onSaveAddress, onNavigate }) {
    // Login-la save aana data (refresh panna kooda irukkum)
    const saved = (() => {
        try { return JSON.parse(localStorage.getItem("cc_user")) || {}; }
        catch { return {}; }
    })();

    const photoKey = `cc_photo_${saved.id || saved.email || "guest"}`;

    const [name, setName] = useState(userData?.name || saved.name || "User");
    const [email] = useState(userData?.email || saved.email || "Not provided");
    const [phone, setPhone] = useState(userData?.phone || saved.phone || "");
    const [section, setSection] = useState("");
    const [photo, setPhoto] = useState(localStorage.getItem(photoKey) || "");
    const [editing, setEditing] = useState(false);
    const photoRef = useRef(null);

    const handlePhoto = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image.");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            alert("Image must be below 2 MB.");
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setPhoto(reader.result);
            try {
                localStorage.setItem(photoKey, reader.result);
            } catch {
                alert("Could not save the photo. The image is too large.");
            }
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    const saveProfile = () => {
        // name/phone-ah cc_user-layum update pannu
        const updated = { ...saved, name, phone };
        localStorage.setItem("cc_user", JSON.stringify(updated));
        setEditing(false);
    };

    if (section) {
        return (
            <AccountPage
                initialSection={section}
                userData={{ name, email, phone }}
                address={address}
                onSaveAddress={onSaveAddress}
                onBack={() => setSection("")}
            />
        );
    }

    return (
        <div className="profile-page">

            <div className="profile-header">
                <button onClick={onBack}><ArrowLeft size={22} /></button>
                <h2>My Profile</h2>
                <Settings size={22} />
            </div>

            <div className="profile-user-card">

                <div
                    className="profile-avatar"
                    style={{ position: "relative", overflow: "visible" }}
                >
                    {photo ? (
                        <img
                            src={photo}
                            alt="Profile"
                            style={{
                                width: "100%",
                                height: "100%",
                                borderRadius: "50%",
                                objectFit: "cover"
                            }}
                        />
                    ) : (
                        <User size={42} />
                    )}

                    <button
                        type="button"
                        onClick={() => photoRef.current?.click()}
                        aria-label="Upload profile photo"
                        style={{
                            position: "absolute",
                            bottom: 0,
                            right: 0,
                            width: 30,
                            height: 30,
                            borderRadius: "50%",
                            border: "2px solid white",
                            background: "#f45108",
                            color: "white",
                            display: "grid",
                            placeItems: "center",
                            cursor: "pointer"
                        }}
                    >
                        <Camera size={15} />
                    </button>

                    <input
                        ref={photoRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handlePhoto}
                    />
                </div>

                <h2>{name}</h2>
                <p>Welcome to CARVING-CATCH</p>

                <button
                    className="edit-profile-btn"
                    onClick={() => (editing ? saveProfile() : setEditing(true))}
                >
                    <Edit size={15} />
                    {editing ? "Save Profile" : "Edit Profile"}
                </button>

                {editing && (
                    <div className="edit-name">
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                        />
                        <input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Mobile number"
                        />
                    </div>
                )}
            </div>

            <div className="profile-section">
                <h3>Personal Information</h3>

                <div className="profile-info-item">
                    <Mail size={20} />
                    <div>
                        <small>Email Address</small>
                        <p>{email}</p>
                    </div>
                </div>

                <div className="profile-info-item">
                    <Phone size={20} />
                    <div>
                        <small>Mobile Number</small>
                        <p>{phone || "Not added"}</p>
                    </div>
                </div>

                <div className="profile-info-item">
                    <MapPin size={20} />
                    <div>
                        <small>Delivery Address</small>
                        <p>{address?.text || "Not added"}</p>
                    </div>
                </div>
            </div>

            <div className="profile-section">
                <h3>My Account</h3>

                {[
                    { label: "My Account", icon: User, open: () => setSection("account") },
                    { label: "My Orders", icon: Package, open: () => onNavigate("Orders") },
                    { label: "My Wishlist", icon: Heart, open: () => onNavigate("Wishlist") },
                    { label: "My Address", icon: MapPin, open: () => setSection("address") },
                    { label: "Privacy & Security", icon: ShieldCheck, open: () => setSection("security") },
                    { label: "Help & Support", icon: HelpCircle, open: () => setSection("help") }
                ].map(({ label, icon: Icon, open }) => (
                    <div
                        className="profile-menu-item"
                        key={label}
                        role="button"
                        tabIndex={0}
                        style={{ cursor: "pointer" }}
                        onClick={open}
                        onKeyDown={(e) => e.key === "Enter" && open()}
                    >
                        <Icon /><span>{label}</span><ChevronRight />
                    </div>
                ))}
            </div>

            <button
                className="profile-logout-btn"
                onClick={() => {
                    if (window.confirm("Are you sure you want to logout?")) {
                        onLogout?.();
                    }
                }}
            >
                <LogOut size={20} />
                Logout
            </button>

            <p className="profile-version">CARVING-CATCH v1.0.0</p>
        </div>
    );
}

export default Profile;