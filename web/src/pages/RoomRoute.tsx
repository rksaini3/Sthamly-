// Sthamly web: /room/:code route ko RoomPage se jodta hai.
import { useParams } from "react-router-dom";
import { RoomPage } from "./RoomPage";

export function RoomRoute() {
  const { code = "" } = useParams();
  return <RoomPage key={code} code={code} />;
}
