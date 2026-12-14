-- Fast lookup: already sent this campaign to this IGSID (marketing dedupe).
CREATE INDEX IF NOT EXISTS idx_instagram_deliveries_campaign_recipient_sent
  ON instagram_deliveries (campaign_id, recipient_igsid)
  WHERE status = 'sent' AND campaign_id IS NOT NULL AND recipient_igsid IS NOT NULL;