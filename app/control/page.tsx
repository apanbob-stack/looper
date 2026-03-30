import { getExperienceNames } from "@/lib/experiences";
import ControlClient from "./control-client";

export default async function ControlPage() {
  const experienceNames = await getExperienceNames();
  return <ControlClient experienceNames={experienceNames} />;
}
