import { redirect } from "next/navigation";

/** Leftover Skill product page. Old links open the homepage. */
export default function RetiredSkillVerificationPage() {
  redirect("/");
}
