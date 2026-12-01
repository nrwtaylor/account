import React from 'react';
import Button from '@mui/material/Button';

const DiscordLinkButton = () => {
  return (
    <Button
      variant="contained"
      color="primary"
      href="https://discord.gg/5NPQEB6swq"
      target="_blank"
      rel="noopener noreferrer"
      style={{ display: 'inline-flex', alignItems: 'center' }}
    >
      Join our Discord
    </Button>
  );
};

export default DiscordLinkButton;
