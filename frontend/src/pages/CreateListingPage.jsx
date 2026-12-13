import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AUCTION_CATEGORIES } from '../constants/categories';

function defaultEndTimeValue() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function CreateListingPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: AUCTION_CATEGORIES[0],
    location: 'Mumbai',
    startingPrice: '',
    minimumIncrement: '500',
    endTime: defaultEndTimeValue(),
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        name: file.name,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length + files.length > 4) {
      setError('You can upload at most 4 images per listing');
      return;
    }
    setError('');
    setFiles((prev) => [...prev, ...selected].slice(0, 4));
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = new FormData();
      payload.append('title', form.title.trim());
      payload.append('description', form.description.trim());
      payload.append('category', form.category);
      payload.append('location', form.location.trim() || 'India');
      payload.append('startingPrice', form.startingPrice);
      payload.append('minimumIncrement', form.minimumIncrement);
      payload.append('endTime', new Date(form.endTime).toISOString());

      files.forEach((file) => {
        payload.append('images', file);
      });

      const { data } = await api.post('/auctions', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate(`/auctions/${data.auction._id}`, {
        state: { justCreated: true },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container page">
      <div className="glass-card form-card">
        <h1 className="card-title">Create listing</h1>
        <p className="card-subtitle">
          Add item details and up to 4 images. New listings require admin approval before appearing
          in public search.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              className="form-input"
              placeholder="e.g., 1970 Seiko Diver Automatic"
              value={form.title}
              onChange={handleChange}
              minLength={3}
              maxLength={120}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                name="category"
                className="form-input"
                value={form.category}
                onChange={handleChange}
              >
                {AUCTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="location">
                City / Location
              </label>
              <input
                id="location"
                name="location"
                type="text"
                className="form-input"
                placeholder="e.g., Mumbai, Bengaluru, Jaipur"
                value={form.location}
                onChange={handleChange}
                maxLength={60}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="endTime">
              End time (IST)
            </label>
            <input
              id="endTime"
              name="endTime"
              type="datetime-local"
              className="form-input"
              value={form.endTime}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="startingPrice">
                Starting price (INR ₹)
              </label>
              <input
                id="startingPrice"
                name="startingPrice"
                type="number"
                min="1"
                step="1"
                className="form-input"
                placeholder="25000"
                value={form.startingPrice}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="minimumIncrement">
                Minimum increment (INR ₹)
              </label>
              <input
                id="minimumIncrement"
                name="minimumIncrement"
                type="number"
                min="1"
                step="1"
                className="form-input"
                placeholder="1000"
                value={form.minimumIncrement}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              className="form-input"
              placeholder="Condition, provenance, dimensions, or notable details..."
              value={form.description}
              onChange={handleChange}
              minLength={10}
              maxLength={2000}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="images">
              Images (up to 4, JPG/PNG/WebP, max 5 MB each)
            </label>
            <input
              id="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="form-input"
              onChange={handleFileChange}
              disabled={files.length >= 4}
            />

            {previews.length > 0 && (
              <div className="preview-grid">
                {previews.map((item, idx) => (
                  <div key={item.url} className="preview-item">
                    <img src={item.url} alt={item.name} />
                    <button
                      type="button"
                      className="preview-remove"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${item.name}`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Submit listing'}
          </button>
        </form>
      </div>
    </main>
  );
}
