import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const CATEGORIES = [
    "Web Development", "Mobile Development", "Graphic Design",
    "Writing", "Digital Marketing", "Data & Analytics", "Other"
];

const emptyForm = {
    title: "",
    description: "",
    category: "Web Development",
    price: "",
    deliveryDays: "",
    imageUrl: ""
};

const GigForm = () => {
    const { id } = useParams();       // present when editing
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isEdit) return;
        const load = async () => {
            try {
                const res = await api.get(`/gigs/${id}`);
                const g = res.data.data.gig;
                setForm({
                    title: g.title,
                    description: g.description,
                    category: g.category,
                    price: g.price,
                    deliveryDays: g.deliveryDays,
                    imageUrl: g.imageUrl || ""
                });
            } catch (err) {
                setError(err.response?.data || { message: "Could not load gig." });
            }
        };
        load();
    }, [id, isEdit]);

    const handleChange = (e) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSaving(true);
        try {
            const payload = {
                ...form,
                price: Number(form.price),
                deliveryDays: Number(form.deliveryDays)
            };

            if (isEdit) {
                await api.put(`/gigs/${id}`, payload);
            } else {
                await api.post("/gigs", payload);
            }
            navigate("/my-gigs");
        } catch (err) {
            setError(err.response?.data || { message: "Save failed." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="container">
            <h1>{isEdit ? "Edit Gig" : "Create Gig"}</h1>
            <ErrorMessage message={error?.message} errors={error?.errors} />
            <form onSubmit={handleSubmit} className="form">
                <label>
                    Title
                    <input
                        name="title"
                        value={form.title}
                        onChange={handleChange}
                        required
                        minLength={3}
                        maxLength={120}
                    />
                </label>
                <label>
                    Description
                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        required
                        minLength={20}
                        maxLength={2000}
                        rows={5}
                    />
                </label>
                <label>
                    Category
                    <select
                        name="category"
                        value={form.category}
                        onChange={handleChange}
                    >
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </label>
                <label>
                    Price (R)
                    <input
                        type="number"
                        name="price"
                        value={form.price}
                        onChange={handleChange}
                        required
                        min={1}
                        max={1000000}
                    />
                </label>
                <label>
                    Delivery days
                    <input
                        type="number"
                        name="deliveryDays"
                        value={form.deliveryDays}
                        onChange={handleChange}
                        required
                        min={1}
                        max={365}
                    />
                </label>
                <label>
                    Image URL (optional)
                    <input
                        type="url"
                        name="imageUrl"
                        value={form.imageUrl}
                        onChange={handleChange}
                        maxLength={500}
                        placeholder="https://…"
                    />
                </label>
                <button className="btn" type="submit" disabled={saving}>
                    {saving ? "Saving…" : isEdit ? "Update" : "Create"}
                </button>
            </form>
        </div>
    );
};

export default GigForm;