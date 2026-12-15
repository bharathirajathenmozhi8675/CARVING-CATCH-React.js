import React from "react";
import { ChevronLeft, Utensils, Truck, ShieldCheck, Heart, Mail, Phone, MapPin } from "lucide-react";

const CONTACT = {
    email: "admin@carvingcatch.com",
    phone: "+91 8675390644",
    place: "Tamil Nadu, India"
};

const features = [
    { icon: Utensils, title: "Fresh & Tasty", text: "Nearby restaurants-oda fresh food, ungaloda craving-ku." },
    { icon: Truck, title: "Quick Delivery", text: "Order pannunga, delivery partner veetuku kondu varuvanga." },
    { icon: ShieldCheck, title: "Easy & Safe", text: "Simple ordering, clear tracking, safe checkout." },
    { icon: Heart, title: "Your Favourites", text: "Pidicha food-a wishlist-la save panni, apram order pannunga." }
];

const steps = [
    "Restaurant & food-a select pannunga",
    "Cart-la add panni checkout pannunga",
    "Restaurant prepare pannum, partner deliver pannuvanga"
];

function About({ onBack }) {
    return (
        <section className="about-page">
            <div className="about-top">
                <button className="about-back" onClick={onBack} aria-label="Back">
                    <ChevronLeft size={20} />
                </button>
                <h2>About Us</h2>
            </div>

            <div className="about-hero">
                <span className="about-logo">🍔</span>
                <h1>CARVING-CATCH</h1>
                <p>
                    Unga craving-a catch pannum food ordering app. Pidicha restaurant, pidicha food —
                    ellaam oru idathula, konja taps-la.
                </p>
            </div>

            <h3 className="about-heading">Why CARVING-CATCH?</h3>
            <div className="about-features">
                {features.map(({ icon: Icon, title, text }) => (
                    <div className="about-feature" key={title}>
                        <span className="about-icon"><Icon size={22} /></span>
                        <h4>{title}</h4>
                        <p>{text}</p>
                    </div>
                ))}
            </div>

            <h3 className="about-heading">How it works</h3>
            <ol className="about-steps">
                {steps.map((text, i) => (
                    <li key={text}><span>{i + 1}</span>{text}</li>
                ))}
            </ol>

            <h3 className="about-heading">Contact</h3>
            <div className="about-contact">
                <p><Mail size={16} /> {CONTACT.email}</p>
                <p><Phone size={16} /> {CONTACT.phone}</p>
                <p><MapPin size={16} /> {CONTACT.place}</p>
            </div>
        </section>
    );
}

export default About;