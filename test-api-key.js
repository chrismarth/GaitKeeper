// Simple test script to verify Anthropic API key
require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');

const apiKey = process.env.ANTHROPIC_API_KEY;

console.log('Testing Anthropic API Key...');
console.log('Key present:', !!apiKey);
console.log('Key starts with:', apiKey?.substring(0, 10));
console.log('Key length:', apiKey?.length);
console.log('Key (last 10 chars):', apiKey?.substring(apiKey.length - 10));

const anthropic = new Anthropic({
  apiKey: apiKey,
});

async function testAPI() {
  try {
    console.log('\nMaking test API call...');
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: 'Say "API key is valid" if you can read this.',
        },
      ],
    });
    
    console.log('✅ SUCCESS! API key is valid.');
    console.log('Response:', message.content[0].text);
  } catch (error) {
    console.log('❌ FAILED! API key is invalid or there is an error.');
    console.log('Error:', error.message);
    console.log('Status:', error.status);
    if (error.error) {
      console.log('Error details:', JSON.stringify(error.error, null, 2));
    }
  }
}

testAPI();
