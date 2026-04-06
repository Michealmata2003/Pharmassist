import { useState, useRef, useEffect } from "react";
import { askGemini } from "./gemini";
import ReactMarkdown from "react-markdown";
import "./App.css";

function DrugSearchInput({ index, value, onChange, onRemove, canRemove }) {
  const [suggestions, setSuggestions] = useState([]);
  const [focused, setFocused] = useState(false);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef(null);

  const searchDrugs = async (query) => {
    if (query.length < 2) return setSuggestions([]);
    setSearching(true);
    try {
      const res = await fetch(
        `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${query}"&limit=6`
      );
      const data = await res.json();
      const names = data.results
        ?.map((r) => r.openfda?.brand_name?.[0])
        .filter(Boolean) || [];
      setSuggestions(names);
    } catch {
      setSuggestions([]);
    }
    setSearching(false);
  };

  const handleChange = (e) => {
    onChange(e.target.value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => searchDrugs(e.target.value), 400);
  };

  return (
    <div className="drug-row">
      <div className="drug-num">{index + 1}</div>
      <div className="drug-input-wrap">
        <div className="input-icon-wrap">
          {searching ? (
            <span className="field-spinner" />
          ) : (
            <svg className="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          )}
          <input
            className="field-input"
            placeholder={`Search drug ${index + 1}...`}
            value={value}
            autoComplete="off"
            onChange={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
          />
        </div>
        {focused && suggestions.length > 0 && (
          <div className="dropdown">
            {suggestions.map((s, i) => (
              <div
                key={i}
                className="dropdown-item"
                onClick={() => {
                  onChange(s);
                  setSuggestions([]);
                }}
              >
                <span className="dropdown-pill">Rx</span>
                {s}
              </div>
            ))}
          </div>
        )}
      </div>
      {canRemove && (
        <button className="remove-btn" onClick={onRemove}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      )}
    </div>
  );
}

export default function App() {
  const [drugs, setDrugs] = useState(["", ""]);
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const addDrug = () => setDrugs([...drugs, ""]);

  const updateDrug = (i, val) => {
    const updated = [...drugs];
    updated[i] = val;
    setDrugs(updated);
  };

  const removeDrug = (i) => {
    if (drugs.length <= 2) return;
    setDrugs(drugs.filter((_, idx) => idx !== i));
  };

  const handleCheck = async () => {
    const filled = drugs.filter((d) => d.trim());
    if (filled.length < 2) return;
    setLoading(true);
    setResult("");

    const prompt = `
      Check for drug interactions between these drugs: ${filled.join(", ")}.
      For each pair, explain:
      1. Whether an interaction exists
      2. The severity (mild, moderate, severe)
      3. What the interaction causes
      4. Clinical recommendation
      Be clear, structured and include a disclaimer.
    `;

    const answer = await askGemini(
      prompt,
      "You are an expert clinical pharmacist specializing in drug interactions. Provide accurate, evidence-based interaction information. Always include a disclaimer that this is for educational purposes only."
    );
    setResult(answer);
    setLoading(false);
  };

  return (
    <div className="app">
      <div className="bg-dots" />
      <div className="container">
        <header className="header">
          <div className="logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
              <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/>
              <path d="m8.5 8.5 7 7"/>
            </svg>
            PharmAssist
          </div>
          <div className="header-tag">Interaction Checker</div>
        </header>

        <div className="hero">
          <div className="hero-left">
            <div className="warning-strip">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              Drug Safety Tool
            </div>
            <h1 className="hero-title">Drug Interaction<br /><span>Checker</span></h1>
          </div>
          <p className="hero-sub">Search and select real verified drugs from the FDA database, then instantly check for potentially dangerous interactions — powered by AI and clinical pharmacist knowledge.</p>
        </div>

        <div className="main-grid">
          <div className="form-section">
            <div className="section-label">
              <span className="section-num">01</span>
              Search & Select Drugs
            </div>

            <p className="search-hint">Type a drug name to search the FDA database and select from results</p>

            <div className="drugs-list">
              {drugs.map((drug, i) => (
                <DrugSearchInput
                  key={i}
                  index={i}
                  value={drug}
                  onChange={(val) => updateDrug(i, val)}
                  onRemove={() => removeDrug(i)}
                  canRemove={drugs.length > 2}
                />
              ))}
            </div>

            <button className="add-btn" onClick={addDrug}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Add another drug
            </button>

            <div className="selected-drugs">
              {drugs.filter(d => d.trim()).map((d, i) => (
                <span key={i} className="selected-pill">{d}</span>
              ))}
            </div>

            <button
              className={`calc-btn ${loading ? "loading" : ""}`}
              onClick={handleCheck}
              disabled={loading || drugs.filter(d => d.trim()).length < 2}
            >
              {loading ? (
                <><span className="spinner" /> Checking interactions...</>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/>
                  </svg>
                  Check Interactions
                </>
              )}
            </button>
          </div>

          {result && (
            <div className="result-card">
              <div className="result-header">
                <div className="result-badge">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22,4 12,14.01 9,11.01"/>
                  </svg>
                  Interaction Report
                </div>
                <span className="result-disclaimer">Educational use only</span>
              </div>
              <div className="result-body">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <footer className="footer">
          Built by a pharmacist who codes · Always consult a licensed professional
        </footer>
      </div>
    </div>
  );
}