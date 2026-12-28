"""Emit an inspectable CloudFormation template. Running this file provisions nothing."""
from pathlib import Path
import json

def template():
    ref=lambda name:{'Ref':name}
    attr=lambda name,key:{'Fn::GetAtt':[name,key]}
    policy={'Version':'2012-10-17','Statement':[
        dict(Effect='Allow',Action=['dynamodb:UpdateItem','dynamodb:GetItem','dynamodb:PutItem'],Resource=attr('Counters','Arn'))]}
    resources={}
    def add(name,kind,**props):
        resources[name]={'Type':'AWS::'+kind,'Properties':props}
    add('Counters','DynamoDB::Table',BillingMode='PAY_PER_REQUEST',
        AttributeDefinitions=[dict(AttributeName='bucket',AttributeType='S')],
        KeySchema=[dict(AttributeName='bucket',KeyType='HASH')],
        TimeToLiveSpecification=dict(AttributeName='expiresAt',Enabled=True))
    add('Execution','IAM::Role',AssumeRolePolicyDocument={'Version':'2012-10-17',
        'Statement':[dict(Effect='Allow',Principal={'Service':'lambda.amazonaws.com'},Action='sts:AssumeRole')]},
        Policies=[dict(PolicyName='ShiftLedgerOnly',PolicyDocument=policy)])
    add('TeamDesk','Lambda::Function',Runtime='python3.13',Handler='index.handler',Role=attr('Execution','Arn'),
        MemorySize=256,Timeout=12,Code={'ZipFile':Path(__file__).with_name('handler.py').read_text('utf8')},
        Environment={'Variables':{'TABLE':ref('Counters'),'ORIGIN':ref('Origin'),'SALT':ref('Salt')}})
    add('RoomService','Lambda::Url',TargetFunctionArn=attr('TeamDesk','Arn'),AuthType='NONE',
        Cors=dict(AllowOrigins=[ref('Origin')],AllowMethods=['POST'],AllowHeaders=['content-type','x-shift-consent'],MaxAge=600))
    add('UrlAccess','Lambda::Permission',FunctionName=ref('TeamDesk'),Action='lambda:InvokeFunctionUrl',
        Principal='*',FunctionUrlAuthType='NONE')
    add('OnlyViaUrl','Lambda::Permission',FunctionName=ref('TeamDesk'),Action='lambda:InvokeFunction',
        Principal='*',InvokedViaFunctionUrl=True)
    for name in ['UrlAccess','OnlyViaUrl']:
        resources[name]['DependsOn']='RoomService'
    return {'AWSTemplateFormatVersion':'2010-09-09','Description':'Second Sitting shared desk rehearsal in Stockholm',
        'Parameters':{'Origin':dict(Type='String',AllowedPattern='https://[a-z0-9.-]+'),
                      'Salt':dict(Type='String',MinLength=32,NoEcho=True)},
        'Resources':resources,'Outputs':{'Endpoint':{'Value':{'Fn::Join':['',[attr('RoomService','FunctionUrl'),'team']]}},
        'Function':{'Value':ref('TeamDesk')},'Table':{'Value':ref('Counters')}}}
if __name__=='__main__':print(json.dumps(template()))
