# Send Test WhatsApp Webhook to n8n
param (
    [string]$WebhookUrl = "https://torongox.app.n8n.cloud/webhook-test/whatsapp-webhook",
    [string]$Message = "Hi Raw Stitch! Do you have blue polo shirts in size L in stock?"
)

$payload = @{
    object = "whatsapp_business_account"
    entry = @(
        @{
            id = "940473542146750"
            changes = @(
                @{
                    value = @{
                        messaging_product = "whatsapp"
                        metadata = @{
                            display_phone_number = "15552046894"
                            phone_number_id = "1324884867382975"
                        }
                        contacts = @(
                            @{
                                profile = @{ name = "Customer" }
                                wa_id = "8801816295343"
                            }
                        )
                        messages = @(
                            @{
                                from = "8801816295343"
                                id = "wamid.TEST_" + (Get-Date -Format "yyyyMMddHHmmss")
                                timestamp = [int][double]::Parse((Get-Date -UFormat %s))
                                text = @{ body = $Message }
                                type = "text"
                            }
                        )
                    }
                    field = "messages"
                }
            )
        }
    )
}

$jsonBody = $payload | ConvertTo-Json -Depth 10

Write-Host "Sending WhatsApp test payload to $WebhookUrl..." -ForegroundColor Cyan
Write-Host "From Number: 8801816295343" -ForegroundColor Yellow
Write-Host "Message: `"$Message`"" -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod -Uri $WebhookUrl -Method Post -ContentType "application/json" -Body $jsonBody
    Write-Host "`nSUCCESS! n8n received the webhook:" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 5 | Write-Host
} catch {
    Write-Host "`nError sending to $WebhookUrl" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "`nTip: In n8n, make sure you clicked 'Listen for test event' or that your workflow is set to Active!" -ForegroundColor Yellow
}
