import { Alert, CircularProgress, Box } from "@mui/material";
export const Loading = () => <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress aria-label="Loading" /></Box>;
export const Status = ({ status }) => status ? <Alert severity={status.type} sx={{ mb: 2 }}>{status.message}</Alert> : null;
