# Check this queue on AWS and Scan My Shift

## One Check Left

In the [live challenge](https://main.d1y5r7za0sxewu.amplifyapp.com/#one-check), select **Check C2**, **Try all 55**, then **Verify on AWS**. [The live check](one-aws.png) agreed on 57. On the other practice shift the service agreed on skipping and offering 48. Both used 5,040 orders per scenario.

This mode sends the numeric queue below plus two zero-based crate indices, their two maximum shortages, minutes charged, choice (−1, 0 or 1) and observed shortage. The Python handler returns four independently calculated offers, the capacity of the submitted queue, the best capacity for the selected outcome and the number of orders per scenario. The browser checks all seven integers. The check shares the existing limit, makes no inference call and cannot establish the truth of a bound. [Replay the study offline](../study/one/README.md).

## Independent queue check

[Open the live register](https://main.d1y5r7za0sxewu.amplifyapp.com/#register-case), change F7 to 9 and choose **Check this queue on AWS**. On 28 December 2026 the live check returned 44 sets for the proposed queue and 44 as the maximum after 5,040 permutations. [See the captured result](queue-check.jpg). The source checkbox remained mandatory. Editing a cell cleared the result.

Import is local. The optional button on the production origin sends a JSON array to /verify on the same Lambda URL. It contains minutes since midnight, ready counts, request size, pickup rows, crate rows and zero-based queue positions. Types use 0 for plates and 1 for tumblers. The browser sends no file, labels, free text or expected offer. As with the scanner, AWS receives network metadata including the source IP. The service uses the same atomic budget for both paths and stores no register. It never calls a model for this check.

Python counts each piece available by each deadline and subtracts cumulative commitments. It returns the proposed capacity, maximum capacity and number of orders examined. A negative one means a booking is short even without a new loan. The client checks all three results and blocks a mismatch. A request failure leaves a clearly local estimate. Agreement does not verify the input or authorize release. [Reproduce the comparison offline](../study/recheck/README.md).

## Scan My Shift

[Open the scanner](https://main.d1y5r7za0sxewu.amplifyapp.com/#scan) · [Client](../src/scan.mjs) · [Lambda](handler.py) · [Stack generator](stack.py)

The school shift has seven incoming crates. Copying one time incorrectly can change a decision by 60 sets. The scanner asks for a photograph of the count sheet, then puts the draft next to the original for correction. The planner receives only validated times, types and whole counts after an explicit confirmation. No model can issue a loan.

## Status at release

The public site, Lambda URL and DynamoDB counters were deployed in Stockholm. A synthetic image reached the EU Nova 2 Lite Converse API. On 28 December 2026 it returned a daily token throttling error, also reproduced directly through the AWS CLI. The [deployed retry](bedrock-retry.jpg) failed again. The EU profile was ACTIVE and its six regions matched the execution policy. The applied daily token quota, cross-region tokens per minute and cross-region requests per minute were all zero. We have no successful live transcription, measured model accuracy or time savings to report. If the quota is restored the same button can retry. No inference runs when the page loads.

- **Try sample offline** opens a prepared school sheet and its editable form. It never uses an AI response.
- **Copy from photo without uploading** displays a local photo next to blank rows. Set the number of bookings and crates first. Manual entry remains available if a row is missing or the model is unavailable.
- **Scan with Bedrock** sends the preview only after the user presses the button. Use a cropped JPG, PNG or WebP under 12 MB without names, faces or contact details. Include the request time, ready plates and tumblers, new sets, one to three confirmed pickups and up to eight crates. State type, count, held, arrival and minutes explicitly. Use 24-hour times on a single day.

## Boundaries

The browser redraws the image as a JPEG up to 1,400 pixels on the longest side and 800,000 bytes. It removes the original file metadata. The [EU inference profile](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) can route within the EU. The handler accepts a fixed transcription request, checks the output shape and returns only allowed fields. Invalid individual numbers become blanks. Transcription can still omit a row or supply a plausible wrong count. Check every row against the original. Editing a field clears the confirmation. The planner and the phone desk never use AI to pick a queue.

The function has permission to invoke the EU model profile and its regional foundation models and to update one counter table. No image, text or inventory is written to a database by the application. Each accepted request reserves a slot in a DynamoDB transaction before calculation or inference. There are 300 total slots including tests, 24 per UTC hour and six per source address per UTC hour. Hourly buckets use a salted digest for the address and expire via DynamoDB TTL, whose deletion is asynchronous. A failed model call still consumes a slot. The service does not retry the model automatically. The application uses no raw request logging. AWS infrastructure processes these requests under the account’s service settings.

The URL is public. Allowed origins and a custom request header constrain browser requests, not independent HTTP clients. The shared cap limits accepted checks and inference attempts. It cannot cap all Lambda traffic or DynamoDB charges. Deleting the stack also deletes the counter and its history. Do not recreate it to reset the cap.

## Reproduce

With Python 3.12 and boto3 installed, run `python -B scan/test_handler.py` from the repository root. Tests use mocks with no AWS calls. Run `node --test test/scan.test.mjs` to check the client. A separate local Chrome check supplied a mocked response with a missing held count. That field stayed blank.

For a private development session, build the planner and run `python -B scan/local.py` with an AWS profile permitted to invoke the EU inference profile. Visit [the loopback scanner](http://127.0.0.1:3269/#scan). Each explicit model request uses the developer’s own AWS account and may cost credits. The local process stops accepting scans after six attempts. It never asks for browser credentials.

For a separate deployment, run `python scan/stack.py` to print the CloudFormation template. Review the public URL permissions and pricing before deploying it in eu-north-1 with CAPABILITY_IAM. Provide a host-only HTTPS Origin and a randomly generated Salt of at least 32 characters. Use the resulting Endpoint output for scanEndpoint in the client and set its production origin check to your host. Rebuild and deploy both HTML files together. No AWS credentials belong in the static build. Budget for [Bedrock](https://aws.amazon.com/bedrock/pricing/), [Lambda](https://aws.amazon.com/lambda/pricing/) and [DynamoDB](https://aws.amazon.com/dynamodb/pricing/on-demand/) separately from hosting.
