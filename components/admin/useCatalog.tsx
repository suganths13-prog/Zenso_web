"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { save } from "@/lib/catalog/actions";
import { type Change } from "@/lib/catalog/schema";
export function useCatalog() {
  const [msg, set] = useState(""),
    [pending, start] = useTransition();
  const files = useRef(new Map<string, { file: File; url: string }>());
  const router = useRouter();
  useEffect(() => {
    const map = files.current;
    return () => {
      map.forEach((x) => URL.revokeObjectURL(x.url));
      map.clear();
    };
  }, []);
  function attach(file: File, model = false) {
    if (
      file.size > (model ? 25 : 5) * 1048576 ||
      !file.size ||
      !(model
        ? /\.(glb|gltf)$/i.test(file.name)
        : ["image/png", "image/webp", "image/jpeg"].includes(file.type))
    ) {
      set(
        model
          ? "Choose a GLB or GLTF up to 25 MB."
          : "Choose JPEG, PNG or WebP up to 5 MB.",
      );
      return;
    }
    const key = "upload-" + crypto.randomUUID();
    files.current.set(key, { file, url: URL.createObjectURL(file) });
    set("");
    return key;
  }
  function run(change: Change, after?: (id?: string) => void) {
    if (pending) return;
    const form = new FormData(),
      json = JSON.stringify(change);
    form.set("change", json);
    let total = 0;
    files.current.forEach(({ file }, k) => {
      if (json.includes('"' + k + '"')) {
        form.set(k, file);
        total += file.size;
      }
    });
    if (total > 45 * 1048576) {
      set("Save in batches of up to 45 MB.");
      return;
    }
    set("");
    start(async () => {
      try {
        const result = await save(form);
        if (result.error) {
          set(result.error);
          return;
        }
        set(result.warning || "Changes saved.");
        after?.(result.id);
        router.refresh();
      } catch {
        set("Unable to save. Check your connection and sign-in.");
      }
    });
  }
  return {
    attach,
    urls: Object.fromEntries(Array.from(files.current, ([k, v]) => [k, v.url])),
    run,
    pending,
    notify: set,
    notice:
      msg || pending ? (
        <div role="status" className="notice">
          {pending ? "Saving changes…" : msg}
          {!pending && (
            <button type="button" onClick={() => set("")} aria-label="Dismiss">
              ×
            </button>
          )}
        </div>
      ) : null,
  };
}
