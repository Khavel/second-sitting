"""Emit an inspectable CloudFormation template. Running this file provisions nothing."""
from pathlib import Path
import json

def template():
    ref=lambda name:{'Ref':name}
    attr=lambda name,key:{'Fn::GetAtt':[name,key]}
    model='amazon.nova-2-lite-v1:0'
    regions=['eu-central-1','eu-north-1','eu-south-1','eu-south-2','eu-west-1','eu-west-3']
    profile={'Fn::Sub':'arn:aws:bedrock:eu-north-1:${AWS::AccountId}:inference-profile/eu.'+model}
    policy={'Version':'2012-10-17','Statement':[
        dict(Effect='Allow',Action='dynamodb:UpdateItem',Resource=attr('Counters','Arn')),
        dict(Effect='Allow',Action='bedrock:InvokeModel',Resource=[profile]+[
            'arn:aws:bedrock:'+region+'::foundation-model/'+model for region in regions])]}
    resources={}
    def add(name,kind,**props):
        resources[name]={'Type':'AWS::'+kind,'Properties':props}
    add('Counters','DynamoDB::Table',BillingMode='PAY_PER_REQUEST',
        AttributeDefinitions=[dict(AttributeName='bucket',AttributeType='S')],
        KeySchema=[dict(AttributeName='bucket',KeyType='HASH')],
        TimeToLiveSpecification=dict(AttributeName='expiresAt',Enabled=True))
    add('Execution','IAM::Role',AssumeRolePolicyDocument={'Version':'2012-10-17',
        'Statement':[dict(Effect='Allow',Principal={'Service':'lambda.amazonaws.com'},Action='sts:AssumeRole')]},
        Policies=[dict(PolicyName='ReadShiftOnly',PolicyDocument=policy)])
    add('ReadSheet','Lambda::Function',Runtime='python3.13',Handler='index.handler',Role=attr('Execution','Arn'),
        MemorySize=256,Timeout=29,Code={'ZipFile':Path(__file__).with_name('handler.py').read_text('utf8')},
        Environment={'Variables':{'TABLE':ref('Counters'),'ORIGIN':ref('Origin'),'SALT':ref('Salt')}})
    add('Scanner','Lambda::Url',TargetFunctionArn=attr('ReadSheet','Arn'),AuthType='NONE',
        Cors=dict(AllowOrigins=[ref('Origin')],AllowMethods=['POST'],AllowHeaders=['content-type','x-shift-consent'],MaxAge=600))
    add('UrlAccess','Lambda::Permission',FunctionName=ref('ReadSheet'),Action='lambda:InvokeFunctionUrl',
        Principal='*',FunctionUrlAuthType='NONE')
    add('OnlyViaUrl','Lambda::Permission',FunctionName=ref('ReadSheet'),Action='lambda:InvokeFunction',
        Principal='*',InvokedViaFunctionUrl=True)
    for name in ['UrlAccess','OnlyViaUrl']:
        resources[name]['DependsOn']='Scanner'
    return {'AWSTemplateFormatVersion':'2010-09-09','Description':'Second Sitting single-purpose scan service in Stockholm',
        'Parameters':{'Origin':dict(Type='String',AllowedPattern='https://[a-z0-9.-]+'),
                      'Salt':dict(Type='String',MinLength=32,NoEcho=True)},
        'Resources':resources,'Outputs':{'Endpoint':{'Value':{'Fn::Join':['',[attr('Scanner','FunctionUrl'),'scan']]}},
        'Function':{'Value':ref('ReadSheet')},'Table':{'Value':ref('Counters')}}}
if __name__=='__main__':print(json.dumps(template()))
