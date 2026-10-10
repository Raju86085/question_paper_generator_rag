import { type FormEvent, useEffect, useState } from "react";
import {
  getAISettings,
  saveAISettings,
  type AISettings,
} from "../api/settings";

export function SettingsPage() {
  const [configuration, setConfiguration] = useState<AISettings | null>(null);
  const [provider, setProvider] = useState<AISettings["provider"]>("template");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAISettings()
      .then((value) => {
        if (cancelled) return;
        setConfiguration(value);
        setProvider(value.provider);
        setModel(value.model);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load settings.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const value = await saveAISettings({
        provider,
        model: model.trim(),
        api_key: apiKey.trim() || undefined,
        clear_api_key: clearKey,
      });
      setConfiguration(value);
      setApiKey("");
      setClearKey(false);
      setSuccess(true);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to save settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-content">
      <section
        className="content-panel settings-panel"
        aria-labelledby="ai-settings-title"
      >
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Settings</p>
            <h2 id="ai-settings-title">AI Model Credentials</h2>
            <p>
              Choose how questions are generated. These settings apply to this
              workspace.
            </p>
          </div>
        </div>
        {loading ? (
          <p className="inline-state">Loading settings...</p>
        ) : (
          <form
            className="upload-form"
            onSubmit={(event) => void submit(event)}
          >
            {error && (
              <p className="form-message is-error" role="alert">
                {error}
              </p>
            )}
            {success && (
              <p className="form-message is-success" role="status">
                Settings saved. Your next generation will use this
                configuration.
              </p>
            )}
            <fieldset
              className="settings-fields"
              disabled={saving || !configuration}
            >
              <label className="field">
                <span>AI provider</span>
                <select
                  value={provider}
                  onChange={(event) => {
                    setProvider(event.target.value as AISettings["provider"]);
                    setSuccess(false);
                  }}
                >
                  <option value="template">
                    Offline templates — no API key needed
                  </option>
                  <option value="openai">OpenAI</option>
                </select>
              </label>
              <label className="field">
                <span>Model name</span>
                <input
                  value={model}
                  onChange={(event) => {
                    setModel(event.target.value);
                    setSuccess(false);
                  }}
                  placeholder="e.g. gpt-4o-mini"
                  required
                  maxLength={255}
                />
                <small>
                  Used when OpenAI is selected. Enter the model available to
                  your account.
                </small>
              </label>
              <label className="field">
                <span>API key</span>
                <input
                  aria-label="API key"
                  type="password"
                  autoComplete="new-password"
                  value={apiKey}
                  disabled={clearKey}
                  onChange={(event) => {
                    setApiKey(event.target.value);
                    setSuccess(false);
                  }}
                  placeholder={
                    configuration?.api_key_configured
                      ? "Key configured — leave blank to keep it"
                      : "Enter your API key"
                  }
                  maxLength={4096}
                  required={
                    provider === "openai" &&
                    (!configuration?.api_key_configured || clearKey)
                  }
                />
                <small>
                  {configuration?.api_key_configured
                    ? "An API key is configured. Enter a new key to replace it."
                    : "No API key is configured."}{" "}
                  Saved keys are never displayed.
                </small>
              </label>
              {configuration?.api_key_configured && (
                <label className="settings-checkbox">
                  <input
                    type="checkbox"
                    checked={clearKey}
                    onChange={(event) => {
                      setClearKey(event.target.checked);
                      setApiKey("");
                      setSuccess(false);
                    }}
                  />
                  Remove the saved key (select offline templates first)
                </label>
              )}
              <button
                className="button button-primary"
                type="submit"
                disabled={provider === "openai" && clearKey}
              >
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </fieldset>
          </form>
        )}
      </section>
    </div>
  );
}
