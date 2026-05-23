export interface TelegramMessage {
  message_id?: number;
  chat: {
    id: number;
    title?: string;
    type?: string;
  };
  from?: {
    id: number;
    is_bot: boolean;
    first_name: string;
    last_name?: string;
    username?: string;
  };
  text?: string;
  caption?: string;
  business_connection_id?: string;
}

export interface TelegramUpdate {
  update_id: number;
  business_message?: TelegramMessage;
  edited_business_message?: TelegramMessage;
}

export interface Message {
  id: string;
  chat_id: number;
  from_name: string | null;
  from_username: string | null;
  message_text: string | null;
  business_connection_id: string | null;
  received_at: string;
  is_from_owner: boolean;
  chat_title: string | null;
  chat_type: string;
  message_id: number | null;
}
