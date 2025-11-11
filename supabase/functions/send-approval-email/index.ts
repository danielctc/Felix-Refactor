declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined; };
};
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY") || "");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ApprovalEmailRequest {
  email: string;
  name?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as ApprovalEmailRequest;
    const { email, name } = body;

    console.log(`Sending approval email to ${email}`);

    const displayName = name || email;
    
    const emailResponse = await resend.emails.send({
      from: "Compare the Cloud <mailing@mailing.comparethecloud.net>",
      to: [email],
      subject: "Your Account Has Been Approved!",
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .header {
                text-align: center;
                padding: 20px 0;
                border-bottom: 2px solid #0066cc;
              }
              .content {
                padding: 30px 0;
              }
              .button {
                display: inline-block;
                padding: 12px 30px;
                background-color: #0066cc;
                color: white;
                text-decoration: none;
                border-radius: 5px;
                margin: 20px 0;
              }
              .footer {
                text-align: center;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                color: #666;
                font-size: 14px;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Compare the Cloud</h1>
            </div>
            <div class="content">
              <h2>Welcome, ${displayName}!</h2>
              <p>Great news! Your account has been approved and you now have full access to Compare the Cloud.</p>
              
              <p>You can now:</p>
              <ul>
                <li>Create and customize reports</li>
                <li>Access our partner ecosystem</li>
                <li>View detailed analytics and insights</li>
                <li>Use all premium features</li>
              </ul>
              
              <div style="text-align: center;">
                <a href="${Deno.env.get("SITE_URL") || "https://canvas-lens.lovable.app"}" class="button">
                  Start Using Your Account
                </a>
              </div>
              
              <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Compare the Cloud. All rights reserved.</p>
            </div>
          </body>
        </html>
      `,
    });

    console.log("Approval email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error sending approval email:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

Deno.serve(handler);
