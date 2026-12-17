const mongoose = require("mongoose");

const botConfigSchema = new mongoose.Schema(
    {
        key: { type: String, required: true, unique: true },
        value: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: true }
);

const BotConfig = mongoose.models.BotConfig || mongoose.model("BotConfig", botConfigSchema);

const userStates = new Map();

const setState = (telegramId, state) => {
    userStates.set(String(telegramId), state);
};

const getState = (telegramId) => {
    return userStates.get(String(telegramId)) || null;
};

const clearState = (telegramId) => {
    userStates.delete(String(telegramId));
};

const setChannelId = async (channelId) => {
    await BotConfig.findOneAndUpdate(
        { key: "admin_channel_id" },
        { key: "admin_channel_id", value: String(channelId) },
        { upsert: true, new: true }
    );
};

const getChannelId = async () => {
    const doc = await BotConfig.findOne({ key: "admin_channel_id" }).lean();
    return doc?.value || process.env.ADMIN_CHANNEL_ID || null;
};

module.exports = {
    setState,
    getState,
    clearState,
    setChannelId,
    getChannelId,
};