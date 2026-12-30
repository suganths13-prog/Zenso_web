import Edit from "@/components/customer/Edit";
import { Action } from "@/components/ui/Controls";
export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">Autumn / Winter 2026</div>
          <h1>
            The Cherry
            <br />
            <em>Edit</em>
          </h1>
          <p>Rich textures. Clean lines. Modern menswear.</p>
          <Action href="/collections">Explore collection</Action>
        </div>
      </section>
      <Edit />
    </>
  );
}
