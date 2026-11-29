import React from "react";
import { Star } from "lucide-react";

// Read-only stars, or clickable when onChange is given
function Stars({ value = 0, size = 16, onChange }) {
    return (
        <span style={{ display: "inline-flex", gap: 2 }}>
            {[1, 2, 3, 4, 5].map(n => (
                <Star
                    key={n}
                    size={size}
                    fill={n <= value ? "#f5a623" : "none"}
                    color={n <= value ? "#f5a623" : "#ccc"}
                    style={{ cursor: onChange ? "pointer" : "default" }}
                    onClick={onChange ? () => onChange(n) : undefined}
                />
            ))}
        </span>
    );
}

export default Stars;