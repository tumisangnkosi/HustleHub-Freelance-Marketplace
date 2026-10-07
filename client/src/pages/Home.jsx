import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Home = () => {
    const { user } = useAuth();

    return (
        <div className="home">
            {/* ───────────── HERO ───────────── */}
            <section className="hero">
                <div className="hero-inner">
                    <span className="hero-badge">
                        Trusted freelance marketplace
                    </span>

                    <h1 className="hero-title">
                        Find the perfect <span className="accent">freelance talent</span> for your next project.
                    </h1>

                    <p className="hero-subtitle">
                        HustleHub+ connects clients with skilled freelancers.
                        Post a gig, get booked, get paid — securely, with
                        built-in tracking of income and estimated taxes.
                    </p>

                    <div className="hero-actions">
                        <Link className="btn btn-primary" to="/gigs">
                            Browse Gigs
                        </Link>

                        {!user && (
                            <Link className="btn btn-outline" to="/register">
                                Get Started — It's Free
                            </Link>
                        )}

                        {user && user.role === "freelancer" && (
                            <Link className="btn btn-outline" to="/gigs/new">
                                Create a Gig
                            </Link>
                        )}

                        {user && user.role === "client" && (
                            <Link className="btn btn-outline" to="/gigs">
                                Start Browsing
                            </Link>
                        )}
                    </div>

                    <div className="hero-stats">
                        <div className="stat">
                            <span className="stat-number">100%</span>
                            <span className="stat-label">Secure</span>
                        </div>
                        <div className="stat">
                            <span className="stat-number">JWT</span>
                            <span className="stat-label">Authentication</span>
                        </div>
                        <div className="stat">
                            <span className="stat-number">RBAC</span>
                            <span className="stat-label">Role-based access</span>
                        </div>
                    </div>
                </div>

                {/* decorative blobs */}
                <div className="hero-blob hero-blob-1" aria-hidden="true" />
                <div className="hero-blob hero-blob-2" aria-hidden="true" />
            </section>

            {/* ───────────── FEATURES ───────────── */}
            <section className="features">
                <h2 className="section-title">Why HustleHub+</h2>
                <p className="section-subtitle">
                    Everything you need to buy and sell freelance services — safely.
                </p>

                <div className="feature-grid">
                    <div className="feature-card">
                        <div className="feature-icon">🔐</div>
                        <h3>Secure by design</h3>
                        <p>
                            JWT authentication, bcrypt-hashed passwords, rate
                            limiting and full input validation on every endpoint.
                        </p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">🎯</div>
                        <h3>Role-based access</h3>
                        <p>
                            Freelancers manage their own gigs. Clients browse
                            and book. Everyone sees only what they should.
                        </p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">💰</div>
                        <h3>Track your income</h3>
                        <p>
                            Every booking generates a transaction record.
                            Freelancers get a clear view of earnings and
                            estimated tax obligations.
                        </p>
                    </div>
                </div>
            </section>

            {/* ───────────── HOW IT WORKS ───────────── */}
            <section className="how">
                <h2 className="section-title">How it works</h2>
                <p className="section-subtitle">
                    From sign-up to pay-out in three simple steps.
                </p>

                <div className="how-grid">
                    <div className="how-step">
                        <span className="how-number">1</span>
                        <h3>Create your account</h3>
                        <p>
                            Register as a <strong>freelancer</strong> to offer
                            services, or as a <strong>client</strong> to hire.
                        </p>
                    </div>

                    <div className="how-step">
                        <span className="how-number">2</span>
                        <h3>Post or browse gigs</h3>
                        <p>
                            Freelancers create listings in seconds. Clients
                            filter by category, price and keywords.
                        </p>
                    </div>

                    <div className="how-step">
                        <span className="how-number">3</span>
                        <h3>Book and get booked</h3>
                        <p>
                            Confirm a booking with one click. Every transaction
                            is recorded automatically.
                        </p>
                    </div>
                </div>
            </section>

            {/* ───────────── FINAL CTA ───────────── */}
            {!user && (
                <section className="cta">
                    <div className="cta-inner">
                        <h2>Ready to hustle smarter?</h2>
                        <p>
                            Join HustleHub+ today and start connecting with
                            clients or freelancers in minutes.
                        </p>
                        <Link className="btn btn-primary btn-lg" to="/register">
                            Create your free account
                        </Link>
                    </div>
                </section>
            )}

            {/* ───────────── FOOTER ───────────── */}
            <footer className="footer">
                <div className="footer-inner">
                    <span className="footer-brand">HustleHub+</span>
                    <span className="footer-copy">
                        © {new Date().getFullYear()} HustleHub. Built for the
                        POE.
                    </span>
                </div>
            </footer>
        </div>
    );
};

export default Home;