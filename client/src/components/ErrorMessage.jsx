const ErrorMessage = ({ message, errors }) => {
    if (!message && (!errors || errors.length === 0)) return null;

    return (
        <div className="error-box" role="alert">
            {message && <p>{message}</p>}
            {errors && errors.length > 0 && (
                <ul>
                    {errors.map((e, i) => (
                        <li key={i}>
                            <strong>{e.field}:</strong> {e.message}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default ErrorMessage;