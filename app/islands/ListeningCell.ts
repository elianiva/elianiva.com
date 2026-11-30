import { Schema } from "effect";
import { Island } from "../island";
import { sharedApi } from "../island/api";

export const ListeningCell = Island.define({
  component: () => import("../ui/listening-cell").then((m) => m.ListeningCell),
  props: Schema.Struct({}),
  layers: [sharedApi],
});
